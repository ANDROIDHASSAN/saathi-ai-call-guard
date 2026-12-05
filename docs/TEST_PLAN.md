# Test plan

Run: `cd web && npm run verify` (lint → typecheck → unit tests → production build).

| Suite | What it proves |
|---|---|
| `tests/stageTracker.test.ts` | Digital arrest reaches all 4 stages → SCAM; cloned "son" from unknown number → SCAM; genuine courier → GENUINE; OTP / AnyDesk / isolation alone → SCAM; authority + fear → SUSPICIOUS; saved family number not flagged; whole-word matching ("first" ≠ "fir"); postal "pin code" ≠ PIN |
| `tests/services.test.ts` | Genuine Uber/Swiggy calls pass; fake Amazon OTP refund, fake Blue Dart fee, "HDFC" CVV ask → SCAM; "SBI" from a personal mobile → SUSPICIOUS; foreign number claiming police → SCAM; caller-number classes (1600, 140, mobile, landline, international) |
| `tests/security.test.ts` | Victim data masked at write time; only UPI IDs/links are matchable (no enumeration oracle); rate limit window and reset; spoofed X-Forwarded-For ignored; Zod rejects empty/oversized/malformed input |
| `tests/extractors.test.ts` | UPI IDs (case-insensitive, emails rejected), Indian mobiles in all formats, IFSC, account numbers, amounts, links, de-duplication, masking |

Manual end-to-end (recorded in the demo): forwarded call → agent → `/api/calls` → dashboard entry within 3 s →
the captured UPI ID returns SCAM in "Check before you pay". Unauthenticated report → 401.
