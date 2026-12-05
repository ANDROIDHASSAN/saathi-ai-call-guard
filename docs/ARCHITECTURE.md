# Architecture

## Components
| Part | Tech | Responsibility |
|---|---|---|
| Voice agent (`agent/`) | LiveKit Agents (Python), Vobiz SIP trunk | Answers forwarded calls, asks who is calling and why, keeps the transcript, ends scam calls politely |
| Web app (repo root) | Next.js 15 App Router, TypeScript strict, Tailwind, Zod | Verdict engine, APIs, family dashboard, "Check before you pay" |
| Verdict engine | Pure TypeScript functions | `analyzeTranscript()` → verdict, stages, reasons, indicators |

## Scam Stage Tracker
Genuine institutions follow a slow, written, in-person process. Scams compress it into one call:
**Authority → Fear → Isolation → Payment.** The tracker matches whole phrases per stage and decides:

- **SCAM:** any OTP/PIN/CVV/remote-app ask · any isolation ("don't tell anyone", "stay on video") · payment with an
  authority, service or threat · a family claim from an unknown number with fear or payment · a foreign number claiming authority
- **SUSPICIOUS:** authority + fear · a payment ask · a family claim from an unknown number · a "bank" calling from a personal mobile
- **GENUINE:** otherwise (e.g. an Uber driver at the gate)

## Data flow
1. The agent posts the running transcript to `POST /api/check` each turn and acts on the verdict.
2. At the end it posts the call to `POST /api/calls` with a Bearer secret. The server re-computes the verdict — the model's opinion is never trusted.
3. Numbers are masked before storage. Payment destinations are stored so `Check before you pay` can match them.

## Why rules, not an LLM, decide
Deterministic, explainable to a family in one sentence, testable, zero cost and latency per turn, and immune to a
scammer talking the model into a different answer (prompt injection).
