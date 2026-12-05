"""Structured call logging for the Saathi agent.

Every line is prefixed with the call id so a whole call can be followed with one grep:
    grep "call=room-abc" agent.log
"""

from __future__ import annotations

import logging
import os
import re
import time
from dataclasses import dataclass, field

from livekit.agents import (
    AgentSession,
    AgentStateChangedEvent,
    CloseEvent,
    ConversationItemAddedEvent,
    ErrorEvent,
    MetricsCollectedEvent,
    UserStateChangedEvent,
    metrics,
)

logger = logging.getLogger("saathi")
# Transcript text is personal data: logged only when explicitly enabled, and digits are always redacted.
LOG_TRANSCRIPTS = os.environ.get("LOG_TRANSCRIPTS", "") == "1"
_DIGITS = re.compile(r"\d{3,}")


def redact(text: str) -> str:
    """Hides OTPs, account and phone numbers before anything reaches a log."""
    return _DIGITS.sub("[redacted]", text)


def mask(number: str) -> str:
    """Keeps the last 4 digits of a phone number for logs."""
    return f"…{number[-4:]}" if len(number) >= 4 else "unknown"


@dataclass
class CallLog:
    """Per-call logger with timing helpers."""

    call_id: str
    started: float = field(default_factory=time.monotonic)

    def elapsed(self) -> float:
        return time.monotonic() - self.started

    def info(self, event: str, **fields: object) -> None:
        details = " ".join(f"{k}={v!r}" for k, v in fields.items())
        logger.info("call=%s t=%.1fs %s %s", self.call_id, self.elapsed(), event, details)

    def warning(self, event: str, **fields: object) -> None:
        details = " ".join(f"{k}={v!r}" for k, v in fields.items())
        logger.warning("call=%s t=%.1fs %s %s", self.call_id, self.elapsed(), event, details)


def attach(session: AgentSession[None], log: CallLog) -> None:
    """Logs every conversation item, state change, latency metric, error and the close reason."""

    @session.on("conversation_item_added")
    def _item(ev: ConversationItemAddedEvent) -> None:
        role = getattr(ev.item, "role", None)
        text = getattr(ev.item, "text_content", None)
        if role and text:
            shown = redact(text) if LOG_TRANSCRIPTS else f"<{len(text)} chars>"
            log.info("say" if role == "assistant" else "heard", role=role, text=shown)

    @session.on("agent_state_changed")
    def _agent_state(ev: AgentStateChangedEvent) -> None:
        log.info("agent_state", state=f"{ev.old_state}->{ev.new_state}")

    @session.on("user_state_changed")
    def _user_state(ev: UserStateChangedEvent) -> None:
        log.info("user_state", state=f"{ev.old_state}->{ev.new_state}")

    @session.on("metrics_collected")
    def _metrics(ev: MetricsCollectedEvent) -> None:
        metrics.log_metrics(ev.metrics, logger=logger)

    @session.on("error")
    def _error(ev: ErrorEvent) -> None:
        log.warning("pipeline_error", source=type(ev.source).__name__, error=redact(str(ev.error))[:200])

    @session.on("close")
    def _close(ev: CloseEvent) -> None:
        log.info("session_closed", reason=str(ev.reason), error=redact(str(ev.error)) if ev.error else None)
