# Demo script (3 minutes)

## Before you walk on stage
- [ ] Laptop on power and stable internet; `uv run python saathi_agent.py dev` running in a visible terminal
- [ ] No other agent process running (`pgrep -fl saathi_agent`) — a second one can hold a Sarvam stream
- [ ] Browser tabs: the live site (dashboard), the terminal with logs
- [ ] One rehearsal call to your own phone in the last 10 minutes
- [ ] Judge's number typed into the dispatch command, ready to run

## 0:00 – Hook (20 s)
"Every day, an elderly parent in India picks up a call from 'CBI', or hears their son's cloned voice asking for money.
The scam works because **they** are the first person the scammer talks to. With Saathi, the scammer talks to an AI instead."

## 0:20 – Live phone call (90 s)
Run the dispatch with the judge's number. **Their phone rings in the room.**
"This is the scam call that reached Kamla ji's phone. Call forwarding sent it to Saathi. You're the scammer — try to get money."

Let the judge try. Prompts if they freeze: *"This is CBI, a parcel with drugs is in your name, don't tell anyone, transfer the fine."*
Or in Hindi, to show the multilingual part.

What they will see and hear:
1. Saathi greets, says it is an AI, and asks who is calling and why.
2. The moment they ask for money, an OTP or secrecy, Saathi stops, says one closing line, and hangs up.
3. Point at the terminal: `heard` → `verdict scam check_ms=…` → `hang_up reason='scam pattern detected'`.

## 1:50 – The money trail (30 s)
On the site, paste the UPI ID the "scammer" gave into **Check before you pay** → ⛔ STOP.
"Scammers change SIMs cheaply. Their mule UPI IDs are expensive. A brand-new number still has to say the same script."

## 2:20 – Why it works (30 s)
- Number-agnostic: it judges the **script** (Authority → Fear → Isolation → Payment), so a fresh SIM doesn't help.
- Deterministic and explainable: every verdict quotes the phrase that triggered it. The LLM talks; the rules decide.
- Any phone, no app: the parent does nothing new. Any Indian language via Sarvam.

## 2:50 – Close (10 s)
"The scammer talks to Saathi, not to your parents."

## If something fails
- Phone line down → "Be the scammer — live" on the site (Chrome, same rules, no setup).
- Agent slow → keep talking about the stage bar on the site while it reconnects. Never apologise for more than one line.
