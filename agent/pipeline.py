"""Voice pipeline for Saathi: Sarvam + ElevenLabs ears and voice, Azure OpenAI brain, LiveKit turn-taking.

Choices are measured, not guessed (see docs/AGENT.md):
- Sarvam saaras:v3 in translate mode hears 23 Indian languages and hands English to the
  deterministic Scam Stage Tracker, so one rule set covers Hindi, Kannada, Tamil and more.
- Sarvam bulbul:v4-flash speaks Indian English with ~0.5 s to first audio in our benchmark.
- ElevenLabs is the backup for both ears and voice, so a provider outage never drops a call.
- The multilingual end-of-utterance model waits through "uh, I am just..." instead of cutting in.
"""

from __future__ import annotations

import os
from collections.abc import Callable
from typing import Any

from livekit.agents import AgentSession, TurnHandlingOptions, llm, stt, tts, vad
from livekit.plugins import elevenlabs, openai, sarvam
from livekit.plugins.turn_detector.multilingual import MultilingualModel

TTS_SPEAKER = os.environ.get("SARVAM_TTS_SPEAKER", "ishita_enhi_customer")
STT_LANGUAGE = os.environ.get("SARVAM_STT_LANGUAGE", "unknown")
ELEVEN_VOICE = os.environ.get("ELEVEN_VOICE_ID", elevenlabs.DEFAULT_VOICE_ID)


def _has(key: str) -> bool:
    return bool(os.environ.get(key, "").strip())


def build_stt(voice_activity: vad.VAD) -> stt.STT[Any]:
    """Sarvam first; if its stream drops, ElevenLabs Scribe, then Groq Whisper, so the call never drops."""
    chain: list[stt.STT[Any]] = [sarvam.STT(model="saaras:v3", mode="translate", language=STT_LANGUAGE)]
    if _has("ELEVEN_API_KEY"):
        chain.append(elevenlabs.STT(model="scribe_v2_realtime"))
    if _has("GROQ_API_KEY"):
        chain.append(
            openai.STT(
                model="whisper-large-v3-turbo",
                base_url="https://api.groq.com/openai/v1",
                api_key=os.environ["GROQ_API_KEY"].strip(),
                detect_language=True,
                use_realtime=False,
            )
        )
    if len(chain) == 1:
        return chain[0]
    return stt.FallbackAdapter(chain, vad=voice_activity, attempt_timeout=5.0)


def build_llm() -> llm.LLM[Any]:
    """Azure OpenAI gpt-4.1 runs the conversation; the verdict never depends on it."""
    return openai.LLM.with_azure(model="gpt-4.1", azure_deployment="gpt-4.1", temperature=0.3)


def build_tts() -> tts.TTS[Any]:
    """Sarvam v4-flash, then ElevenLabs Flash v2.5, then Sarvam v3; big chunks never split a sentence."""
    smooth: dict[str, Any] = {"min_buffer_size": 120, "max_chunk_length": 250, "speech_sample_rate": 16000}
    chain: list[tts.TTS[Any]] = [
        sarvam.TTS(model="bulbul:v4-flash", target_language_code="en-IN", speaker=TTS_SPEAKER, **smooth)
    ]
    if _has("ELEVEN_API_KEY"):
        chain.append(elevenlabs.TTS(model="eleven_flash_v2_5", voice_id=ELEVEN_VOICE))
    chain.append(sarvam.TTS(model="bulbul:v3", target_language_code="en-IN", speaker="priya", **smooth))
    return tts.FallbackAdapter(chain)


def watch_translation(ears: stt.STT[Any], on_untranslated: Callable[[], None]) -> None:
    """Backup STTs transcribe the caller's own language; the English rules must then fail safe."""
    if not isinstance(ears, stt.FallbackAdapter):
        return

    def _changed(ev: stt.AvailabilityChangedEvent) -> None:
        if not ev.available and isinstance(ev.stt, sarvam.STT):
            on_untranslated()

    ears.on("stt_availability_changed", _changed)


def build_session(voice_activity: vad.VAD, on_untranslated: Callable[[], None]) -> AgentSession[None]:
    ears = build_stt(voice_activity)
    watch_translation(ears, on_untranslated)
    return AgentSession(
        stt=ears,
        llm=build_llm(),
        tts=build_tts(),
        vad=voice_activity,
        turn_handling=TurnHandlingOptions(
            turn_detection=MultilingualModel(),
            endpointing={"min_delay": 0.4, "max_delay": 2.5},
            # Stop at once when talked over, but resume if it was only line noise.
            interruption={
                "min_duration": 0.4,
                "resume_false_interruption": True,
                "false_interruption_timeout": 1.0,
            },
            # Start thinking while the caller is still finishing the sentence.
            preemptive_generation={"enabled": True},
        ),
    )
