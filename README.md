# Saathi — the scammer talks to Saathi, not to your parents

> **Fraud Shield: Fighting AI-Powered Scams** · PromptWars x Quad Bengaluru · 5 December 2026

![CI](https://github.com/ANDROIDHASSAN/saathi-ai-call-guard/actions/workflows/ci.yml/badge.svg)

🔗 **Live demo:** https://saathi-ai-call-guard.vercel.app · zero keys needed for the judge quickstart

Saathi is an AI call guard for elderly parents. It **answers unknown calls before the parent does**, using
ordinary carrier call forwarding, so it works on **any phone, even a basic keypad phone, with no app**.
Family numbers always ring through. Fake police, "digital arrest", fake bank/courier and cloned-voice calls are
stopped **before a single word reaches the parent** — and the scammer's UPI ID is captured so nobody else pays it.

## How we address the evaluation areas

| Area | What we did |
|---|---|
| **Problem alignment** | Built for the brief's persona (not tech-savvy, scared, rushed) at the **Approach** stage: the scam call reaches an AI, not the parent. Works on keypad phones via carrier call forwarding, no app. |
| **Code quality** | Strict TypeScript, no `any`, no lint suppressions; small single-purpose modules (`src/lib/stageTracker.ts`, `extractors.ts`, `schemas.ts`, `rateLimit.ts`); no file over 200 lines; agent passes `ruff` and `mypy --strict`. |
| **Security** | Zod validation on every API input, timing-safe Bearer secret for agent reports, per-IP rate limiting, CSP / HSTS / X-Frame-Options DENY / nosniff / Permissions-Policy, caller numbers masked at write time, no raw audio on the server. |
| **Efficiency** | Deterministic stage tracker and extractors decide first (no model call needed for the verdict); ~103 kB shared first-load JS; LLM only drives the conversation, never the safety decision. |
| **Testing** | 54 web unit tests (Vitest) + 14 agent tests (pytest); a labelled benchmark of 30 real-world call scripts (18 scams, 12 genuine) requires **100% scam recall and zero genuine calls blocked** (`tests/benchmark.test.ts`); `npm run verify` = lint + typecheck + tests + production build; GitHub Actions CI on every push. |
| **Deployment** | `Dockerfile` for **Google Cloud Run** (non-root user, listens on `$PORT`); live on Vercel. |
| **Accessibility** | 18px+ type, high contrast, skip link, `aria-live` verdicts, reduced-motion support, keyboard navigable, read-aloud; the parent needs no screen at all. |

---

## The challenge, in the organisers' words

> *"Pick either stage, the approach or the hook, and build an AI-powered solution that helps people spot the scam
> and stop it before any money or data is lost."*
>
> *Who you're building for: not tech-savvy, scared and rushed — elderly parents, first-time smartphone users.
> "Your solution should work for them, not just look good in a demo."*

**Our stage: the Approach.** Every scam first has to *reach* the victim. Saathi makes sure it reaches an AI instead.
**Our scam type: fake calls** — fake police/CBI ("digital arrest"), cloned voice of a relative, fake bank / courier / delivery.

## Requirement → feature → file

| Brief requirement | How Saathi meets it | Where |
|---|---|---|
| Pick a stage: the approach | Unknown calls are forwarded to Saathi's number and answered by the AI first | `agent/`, `HowItWorks.tsx` |
| Spot the scam | **Scam Stage Tracker**: deterministic rules over the call transcript (Authority → Fear → Isolation → Payment) | `src/lib/stageTracker.ts`, `scamRules.ts` |
| Stop it before money or data is lost | Scam calls never reach the parent; OTP/PIN/remote-app asks are an instant block | `stageTracker.ts` (`CRITICAL_ASKS`) |
| Stop it for others too | Payment destinations (UPI, account, IFSC, phone) are extracted and power **Check before you pay** | `extractors.ts`, `api/check/route.ts` |
| Fake calls, digital arrest, fake police/CBI | Authority + isolation rules; "no digital arrest exists" fact | `scamRules.ts` |
| KYC/bank, courier/parcel, delivery & ride apps | Conventions of Uber, Ola, Swiggy, Zomato, Amazon, Flipkart, couriers, banks, telecom, electricity | `services.ts` |
| A cloned voice of a relative | Family is trusted by **number**, never by voice. "It's me, your son" from an unknown number is flagged | `stageTracker.ts` (`FAMILY_CLAIMS`) |
| Any Indian language | Phone agent uses Sarvam `saaras:v3` in translate mode: 23 Indian languages are auto-detected and translated to English as they are transcribed, so one tracker covers Hindi, Kannada, Tamil, Telugu, Marathi, Bengali… | `agent/saathi_agent.py` |
| Scammer on a brand-new number | Verdict depends on the script (what is said and asked), not on number reputation; scammer UPI IDs are remembered across numbers | `stageTracker.ts`, `NewNumber.tsx` |
| Help in the moment, live | "Be the scammer — live": speak as the caller in the browser and watch each stage light up and the call get cut | `LiveCall.tsx` |
| Caller-ID signals | 1600-series (regulated BFSI), 140-series (telemarketing), foreign number claiming to be Indian police | `services.ts` (`classifyNumber`) |
| Works for someone not tech-savvy, scared, rushed | The parent does **nothing new**. Family sets it up once. Alerts are one plain sentence. Large text, WCAG AA | `page.tsx`, `docs/ACCESSIBILITY.md` |
| Help in the moment | The AI is *on* the call; verdict is computed per turn in milliseconds without a model | `stageTracker.ts` |
| Who to contact next | 1930, cybercrime.gov.in, Sanchar Saathi (Chakshu) on every verdict | `scamRules.ts` (`SAFETY_FACTS`) |
| Build in English | All UI, prompts and docs in English | — |

## Judge quickstart (zero keys, 60 seconds)

```bash
npm install && npm run dev     # http://localhost:3000
```

1. **Live call feed** shows five screened calls. *Fake CBI officer* → ⛔ SCAM, all four stages reached, UPI `rbi.verify@okaxis` captured. *Genuine Uber driver* → ✅ looks genuine.
2. In **Check before you pay**, paste `rbi.verify@okaxis` → ⛔ *"was given by a scammer posing as 'CBI officer' on a call Saathi blocked."*
3. Paste `Calling from Amazon, tell me the OTP to credit your refund` → ⛔ SCAM, with the Amazon-specific rule.

## Architecture

```
Unknown caller ─► parent's phone (unanswered/forwarded) ─► Saathi number (Vobiz SIP) ─► LiveKit voice agent
                                                                     │ every turn: POST /api/check
                                                                     │ end of call: POST /api/calls (Bearer secret)
                                                                     ▼
                                     Next.js app ── Scam Stage Tracker (pure functions) ── call log ── family dashboard
```

**The LLM talks; the rules decide.** The voice model only runs the conversation. The verdict comes from
`analyzeTranscript()` — deterministic, explainable, unit-tested, and free to run on every turn.
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## The phone agent (`agent/`)

A LiveKit Agents worker that answers calls arriving on the Saathi number through a Vobiz SIP trunk.

- Voice stack: **Sarvam** speech-to-text-translate (any Indian language → English), **Azure OpenAI gpt-4.1** for the conversation, **Sarvam bulbul** voice; **ElevenLabs** (Scribe + Flash v2.5) as backup ears and voice.
- Greets: *"This is Saathi, an AI call assistant answering for Kamla ji. May I know your name, and what this call is about?"*
- Sends every final caller sentence to `/api/check`; on the first **SCAM** verdict it says one closing line and hangs up.
- Saved family numbers (`FAMILY_NUMBERS`) are never screened.
- Reports every call to `/api/calls` (Bearer secret) so the family dashboard updates live.
- If the verdict service is unreachable it fails safe to *suspicious*, never to *genuine*.

```bash
cd agent && cp .env.example .env   # fill LiveKit + AGENT_SECRET
uv sync && uv run pytest -q && uv run python saathi_agent.py dev
```
Telephony (live): Vobiz DID → Vobiz inbound trunk → LiveKit SIP URI → LiveKit inbound trunk → individual dispatch rule (room `call-<caller>-<random>`) → agent `saathi`. Call recording on the trunk is **off** by design: no raw audio is stored.

## Security · Accessibility · Ethics

- Zod on every input, Bearer secret with timing-safe compare for agent reports, rate limiting, CSP/HSTS/X-Frame-Options/nosniff/Permissions-Policy, caller numbers masked at write time, no raw audio on the server (browser test-call recordings stay on the device). [docs/SECURITY.md](docs/SECURITY.md)
- Large type (18px+), high contrast, skip link, `aria-live` results, reduced motion. [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md)
- Saathi always says it is an AI assistant, never threatens, never pays, never shares data. [docs/ETHICS.md](docs/ETHICS.md)

## Testing

```bash
npm run verify                       # web: lint + typecheck + unit tests + production build
cd agent && uv run pytest -q         # agent: screening logic (ruff + mypy --strict also run in CI)
```
54 web unit tests (including the 30-case benchmark) and 14 agent tests cover every stage rule, critical asks, cloned-relative claims, service conventions, caller-number
classes, extractors and false-positive guards (e.g. a postal *pin code* is not a *PIN* request).
See [docs/TEST_PLAN.md](docs/TEST_PLAN.md).

## Honest limits

- Keyword rules can miss a novel script; the tracker is tuned to block on the *asks* (secrecy, payment, OTP) that every scam needs.
- Caller IDs can be spoofed, so the number only adds or removes suspicion — it never clears a call alone.
- We do **not** claim to detect deepfake audio. Saathi defeats voice cloning by never trusting a voice: family is trusted by number.
- The call log is in memory in this prototype (single instance).
