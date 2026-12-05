"""Saathi phone agent: answers forwarded calls (Vobiz SIP -> LiveKit) before the elder does.

Every final caller utterance is sent to the web app's deterministic Scam Stage Tracker.
On a SCAM verdict the agent says one closing line and hangs up; every call is reported to the
family dashboard at the end.
"""

from __future__ import annotations

import asyncio
import logging
import os

import aiohttp
from dotenv import load_dotenv
from livekit import api
from livekit.agents import (
    Agent,
    AgentServer,
    AgentSession,
    JobContext,
    UserInputTranscribedEvent,
    cli,
)
from livekit.agents.beta import EndCallTool
from livekit.plugins import elevenlabs, openai, sarvam

from screening import (
    FAMILY_MESSAGE,
    GENUINE_CLOSING,
    GREETING,
    INSTRUCTIONS,
    SCAM_CLOSING,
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
logger = logging.getLogger("saathi")

API_BASE = os.environ.get("SAATHI_API_BASE", "https://saathi-ai-call-guard.vercel.app").rstrip("/")
AGENT_SECRET = os.environ.get("AGENT_SECRET", "")
FAMILY = parse_family_numbers(os.environ.get("FAMILY_NUMBERS"))
HTTP_TIMEOUT = aiohttp.ClientTimeout(total=4)
OUTBOUND_TRUNK_ID = os.environ.get("SIP_OUTBOUND_TRUNK_ID", "")
STT_LANGUAGE = os.environ.get("SARVAM_STT_LANGUAGE", "unknown")

END_CALL_HINT = (
    "Call this once you know who is calling and why, after telling them you will let Kamla ji know."
)

server = AgentServer()


class SaathiAgent(Agent):
    def __init__(self) -> None:
        super().__init__(
            instructions=INSTRUCTIONS,
            tools=[
                EndCallTool(
                    extra_description=END_CALL_HINT,
                    end_instructions=GENUINE_CLOSING,
                    ignore_on_enter=True,
                )
            ],
        )

    async def on_enter(self) -> None:
        await self.session.say(GREETING, allow_interruptions=True)


async def check_transcript(http: aiohttp.ClientSession, transcript: str) -> Verdict:
    """Asks the Scam Stage Tracker for a verdict. Fails safe to 'suspicious' if unreachable."""
    try:
        async with http.post(f"{API_BASE}/api/check", json={"text": transcript[-4000:]}) as res:
            if res.status != 200:
                return "suspicious"
            body = await res.json()
            return parse_verdict(body.get("verdict"))
    except (aiohttp.ClientError, asyncio.TimeoutError):
        logger.warning("verdict service unreachable; treating call as suspicious")
        return "suspicious"


async def report_call(http: aiohttp.ClientSession, state: CallState) -> None:
    if not AGENT_SECRET:
        logger.warning("AGENT_SECRET not set; call not reported to the dashboard")
        return
    body = build_report(state, guess_identity(state.transcript))
    try:
        async with http.post(
            f"{API_BASE}/api/calls",
            json=body,
            headers={"authorization": f"Bearer {AGENT_SECRET}"},
        ) as res:
            logger.info("reported call: status=%s", res.status)
    except (aiohttp.ClientError, asyncio.TimeoutError):
        logger.warning("could not report call to the dashboard")


@server.rtc_session(agent_name="saathi")
async def entrypoint(ctx: JobContext) -> None:
    await ctx.connect()
    caller = ""
    dial_to = parse_dial_target(ctx.job.metadata)
    if dial_to and OUTBOUND_TRUNK_ID:
        # Outbound demo: Saathi dials the number and screens whoever answers.
        await ctx.api.sip.create_sip_participant(
            api.CreateSIPParticipantRequest(
                room_name=ctx.room.name,
                sip_trunk_id=OUTBOUND_TRUNK_ID,
                sip_call_to=dial_to,
                participant_identity="caller",
                wait_until_answered=True,
            )
        )
        caller = dial_to
    elif not ctx.is_fake_job():  # console mode has no SIP caller to wait for
        participant = await ctx.wait_for_participant()
        caller = to_e164(participant.attributes.get("sip.phoneNumber"))
    state = CallState(caller_number=caller, from_family=is_family(caller, FAMILY))
    http = aiohttp.ClientSession(timeout=HTTP_TIMEOUT)

    session: AgentSession[None] = AgentSession(
        # Sarvam translates any Indian language to English as it transcribes, so one English
        # Scam Stage Tracker covers Hindi, Kannada, Tamil, Telugu, Marathi, Bengali and more.
        stt=sarvam.STT(model="saaras:v3", mode="translate", language=STT_LANGUAGE),
        llm=openai.LLM.with_azure(
            model="gpt-4.1-mini",
            azure_deployment=os.environ.get("AZURE_OPENAI_DEPLOYMENT", "gpt-4.1-mini"),
        ),
        tts=elevenlabs.TTS(
            model="eleven_flash_v2_5", voice_id=os.environ.get("ELEVEN_VOICE_ID", "JBFqnCBsd6RMkjVDRZzb")
        ),
    )

    async def hang_up(closing: str) -> None:
        if state.ended:
            return
        state.ended = True
        await session.say(closing, allow_interruptions=False)
        await ctx.delete_room()

    async def on_final_turn(text: str) -> None:
        state.add_turn(text)
        verdict = await check_transcript(http, state.transcript)
        if state.apply_verdict(verdict):
            logger.info("scam detected; ending call")
            await hang_up(SCAM_CLOSING)

    @session.on("user_input_transcribed")
    def _on_transcript(ev: UserInputTranscribedEvent) -> None:
        if ev.is_final and not state.ended:
            asyncio.create_task(on_final_turn(ev.transcript))

    async def on_shutdown() -> None:
        await report_call(http, state)
        await http.close()

    ctx.add_shutdown_callback(on_shutdown)

    await session.start(agent=SaathiAgent(), room=ctx.room)
    if state.from_family:
        # Family is trusted by number and never screened.
        await hang_up(FAMILY_MESSAGE)


if __name__ == "__main__":
    cli.run_app(server)
