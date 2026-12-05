const STEPS: readonly { title: string; body: string }[] = [
  {
    title: "1. Family sets it up once (2 minutes)",
    body: "Save family numbers. On the parent's phone, dial the call-forwarding code so unanswered calls go to the Saathi number. Any phone works, even a basic keypad phone.",
  },
  {
    title: "2. Saathi answers the unknown call",
    body: "“Namaste, this is Saathi, Kamla ji's call assistant. Who is calling and what is it about?” Saathi always says it is an AI assistant.",
  },
  {
    title: "3. The Scam Stage Tracker decides",
    body: "Every real scam follows the same script: Authority → Fear → Isolation → Payment. Deterministic rules, not AI guesses, decide the verdict. One OTP or PIN request is enough to block.",
  },
  {
    title: "4. The family gets one clear line",
    body: "Genuine call: a short note (“Courier, nothing to pay”). Scam: the call is ended, the scammer's UPI ID is captured for “Check before you pay”, and the family is alerted.",
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="rounded-2xl border-2 border-slate-300 bg-white p-6">
      <h2 id="how-title" className="text-2xl font-bold">How Saathi works</h2>
      <ol className="mt-3 flex flex-col gap-4">
        {STEPS.map((s) => (
          <li key={s.title}>
            <h3 className="text-xl font-bold">{s.title}</h3>
            <p className="text-lg text-slate-800">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
