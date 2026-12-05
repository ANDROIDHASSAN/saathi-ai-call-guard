"""Saathi phone agent: answers a suspicious call before the elder does (Vobiz SIP <-> LiveKit).

On the first SCAM verdict it stops, says one closing line, waits until heard, then hangs up."""

from __future__ import annotations

import asyncio
import os
import time
from collections.abc import Awaitable, Callable, Coroutine
from typing import Any

import aiohttp
from dotenv import load_dotenv
from livekit import api
from livekit.agents import (
    Agent,
    AgentServer,
    JobContext,
    JobProcess,
    RunContext,
    UserInputTranscribedEvent,
    cli,
    function_tool,
)
from livekit.agents.llm import StopResponse
from livekit.plugins import silero

import telemetry
from pipeline import build_session
from screening import (
    FAMILY_MESSAGE,
    GENUINE_CLOSING,
    GREETING,
    INSTRUCTIONS,
    SCAM_CLOSING,
    SUSPICIOUS_CLOSING,
    CallState,
    Verdict,
    build_report,
    guess_identity,
    is_family,
    parse_dial_target,
    parse_family_numbers,
    parse_verdict,
    to_e164,
)

load_dotenv()

API_BASE = os.environ.get("SAATHI_API_BASE", "https://saathi-ai-call-guard.vercel.app").rstrip("/")
AGENT_SECRET = os.environ.get("AGENT_SECRET", "").strip()
FAMILY = parse_family_numbers(os.environ.get("FAMILY_NUMBERS"))
HTTP_TIMEOUT = aiohttp.ClientTimeout(total=4)
OUTBOUND_TRUNK_ID = os.environ.get("SIP_OUTBOUND_TRUNK_ID", "")
MAX_CALL_SECONDS = float(os.environ.get("MAX_CALL_SECONDS", "240"))
AUDIO_FLUSH_SECONDS = 0.8  # lets the last words leave the SIP gateway before the room closes


def prewarm(proc: JobProcess) -> None:
    """Loads the VAD once per worker process so calls start without a model-load delay."""
    proc.userdata["vad"] = silero.VAD.load()


server = AgentServer(setup_fnc=prewarm)


class SaathiAgent(Agent):
    def __init__(self, state: CallState, hang_up: Callable[[str, str], Awaitable[None]]) -> None:
        super().__init__(instructions=INSTRUCTIONS)
        self._state = state
        self._hang_up = hang_up

    async def on_enter(self) -> None:
        await self.session.say(GREETING, allow_interruptions=True)

    @function_tool
    async def finish_call(self, context: RunContext[None], caller_name: str, purpose: str) -> None:
        """End a genuine call politely once you know who is calling and why.

        Only call this after the caller has told you their name or organisation AND the purpose.

        Args:
            caller_name: The caller's name or organisation, as they said it.
            purpose: In a few words, why they called.
        """
        if not self._state.turns:
            raise StopResponse()  # nothing heard yet: never end a call on the greeting
        await context.wait_for_playout()
        self._state.claimed_identity = caller_name[:120]
        closing = GENUINE_CLOSING if self._state.verdict == "genuine" else SUSPICIOUS_CLOSING
        await self._hang_up(closing, f"finished: {purpose[:80]}")
        raise StopResponse()


async def check_transcript(http: aiohttp.ClientSession, transcript: str) -> tuple[Verdict, float]:
    """Asks the Scam Stage Tracker for a verdict. Fails safe to 'suspicious' if unreachable."""
    start = time.monotonic()
    try:
        async with http.post(f"{API_BASE}/api/check", json={"text": transcript[-4000:]}) as res:
            body = await res.json() if res.status == 200 else {}
            return parse_verdict(body.get("verdict")), time.monotonic() - start
    except (TimeoutError, aiohttp.ClientError, ValueError):
        return "suspicious", time.monotonic() - start


async def report_call(http: aiohttp.ClientSession, state: CallState, log: telemetry.CallLog) -> None:
    if not AGENT_SECRET:
        log.warning("report_skipped", reason="AGENT_SECRET not set")
        return
    body = build_report(state, state.claimed_identity or guess_identity(state.transcript))
    try:
        headers = {"authorization": f"Bearer {AGENT_SECRET}"}
        async with http.post(f"{API_BASE}/api/calls", json=body, headers=headers) as res:
            log.info("reported", status=res.status, verdict=state.verdict)
    except (TimeoutError, aiohttp.ClientError):
        log.warning("report_failed")


@server.rtc_session(agent_name="saathi")
async def entrypoint(ctx: JobContext) -> None:
    log = telemetry.CallLog(call_id=ctx.room.name)
    await ctx.connect()
    caller = ""
    dial_to = parse_dial_target(ctx.job.metadata)
    if dial_to and OUTBOUND_TRUNK_ID:
        log.info("dialing", to=telemetry.mask(dial_to))
        try:
            await ctx.api.sip.create_sip_participant(
                api.CreateSIPParticipantRequest(
                    room_name=ctx.room.name,
                    sip_trunk_id=OUTBOUND_TRUNK_ID,
                    sip_call_to=dial_to,
                    participant_identity="caller",
                    wait_until_answered=True,
                )
            )
        except api.TwirpError as e:
            sip = e.metadata.get("sip_status")
            log.warning("dial_failed", code=e.code, message=telemetry.redact(e.message), sip=sip)
            ctx.shutdown(reason="dial failed")
            return
        caller = dial_to
        log.info("answered", by=telemetry.mask(dial_to))
    elif not ctx.is_fake_job():  # console mode has no SIP caller to wait for
        participant = await ctx.wait_for_participant()
        caller = to_e164(participant.attributes.get("sip.phoneNumber"))
    state = CallState(caller_number=caller, from_family=is_family(caller, FAMILY))
    log.info("call_started", caller=telemetry.mask(caller), family=state.from_family)
    http = aiohttp.ClientSession(timeout=HTTP_TIMEOUT)
    tasks: set[asyncio.Task[None]] = set()

    def spawn(coro: Coroutine[Any, Any, None]) -> None:
        task = asyncio.create_task(coro)
        tasks.add(task)
        task.add_done_callback(tasks.discard)

    session = build_session(ctx.proc.userdata["vad"])
    telemetry.attach(session, log)

    async def hang_up(closing: str, reason: str) -> None:
        """Ends the call without ever cutting a sentence: stop, speak, wait until heard, then close."""
        if state.ended:
            return
        state.ended = True
        log.info("hang_up", reason=reason, verdict=state.verdict)
        await session.interrupt(force=True)
        await session.say(closing, allow_interruptions=False).wait_for_playout()
        await asyncio.sleep(AUDIO_FLUSH_SECONDS)
        await ctx.delete_room()

    async def on_final_turn(text: str) -> None:
        state.add_turn(text)
        verdict, latency = await check_transcript(http, state.transcript)
        log.info("verdict", verdict=verdict, check_ms=round(latency * 1000), turns=len(state.turns))
        if state.apply_verdict(verdict):
            await hang_up(SCAM_CLOSING, "scam pattern detected")

    @session.on("user_input_transcribed")
    def _on_transcript(ev: UserInputTranscribedEvent) -> None:
        if ev.is_final and ev.transcript.strip() and not state.ended:
            spawn(on_final_turn(ev.transcript))

    async def call_timer() -> None:
        await asyncio.sleep(MAX_CALL_SECONDS)
        await hang_up(GENUINE_CLOSING, "max call duration")

    async def on_shutdown() -> None:
        log.info("call_ended", duration_s=round(log.elapsed(), 1), turns=len(state.turns))
        await report_call(http, state, log)
        await http.close()

    ctx.add_shutdown_callback(on_shutdown)
    await session.start(agent=SaathiAgent(state, hang_up), room=ctx.room)
    spawn(call_timer())
    if state.from_family:
        await hang_up(FAMILY_MESSAGE, "family number")


if __name__ == "__main__":
    cli.run_app(server)
