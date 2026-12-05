"""Voice pipeline for Saathi: Sarvam ears and voice, Azure OpenAI brain, LiveKit turn-taking.

Choices are measured, not guessed (see docs/AGENT.md):
- Sarvam saaras:v3 in translate mode hears 23 Indian languages and hands English to the
  deterministic Scam Stage Tracker, so one rule set covers Hindi, Kannada, Tamil and more.
- Sarvam bulbul:v4-flash speaks Indian English with ~0.5 s to first audio in our benchmark.
- The multilingual end-of-utterance model waits through "uh, I am just..." instead of cutting in.
"""

from __future__ import annotations

import os
from typing import Any

from livekit.agents import AgentSession, TurnHandlingOptions, stt, vad
from livekit.plugins import openai, sarvam
from livekit.plugins.turn_detector.multilingual import MultilingualModel

TTS_SPEAKER = os.environ.get("SARVAM_TTS_SPEAKER", "ishita_enhi_customer")
STT_LANGUAGE = os.environ.get("SARVAM_STT_LANGUAGE", "unknown")


def build_stt(voice_activity: vad.VAD) -> stt.STT[Any]:
    """Sarvam first; if its stream drops, fall back to Groq Whisper instead of dropping the call."""
    primary = sarvam.STT(model="saaras:v3", mode="translate", language=STT_LANGUAGE)
    groq_key = os.environ.get("GROQ_API_KEY", "").strip()
    if not groq_key:
        return primary
    backup = openai.STT(
        model="whisper-large-v3-turbo",
        base_url="https://api.groq.com/openai/v1",
        api_key=groq_key,
        detect_language=True,
        use_realtime=False,
    )
    return stt.FallbackAdapter([primary, backup], vad=voice_activity, attempt_timeout=5.0)


def build_session(voice_activity: vad.VAD) -> AgentSession[None]:
    return AgentSession(
        stt=build_stt(voice_activity),
        llm=openai.LLM.with_azure(
            model="gpt-4.1-mini",
            azure_deployment=os.environ.get("AZURE_OPENAI_DEPLOYMENT", "gpt-4.1-mini"),
            temperature=0.3,
        ),
        tts=sarvam.TTS(model="bulbul:v4-flash", target_language_code="en-IN", speaker=TTS_SPEAKER),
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
