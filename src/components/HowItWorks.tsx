const STEPS: readonly { title: string; body: string }[] = [
  {
    title: "Family sets it up once",
    body: "Save family numbers. On the parent's phone, dial the call-forwarding code so unanswered calls go to Saathi. Any phone works, even a keypad phone.",
  },
  {
    title: "Saathi answers the unknown call",
    body: "“Namaste, this is Saathi, Kamla ji's call assistant. Who is calling and what is it about?” It always says it is an AI assistant.",
  },
  {
    title: "The Scam Stage Tracker decides",
    body: "Every real scam follows one script: Authority → Fear → Isolation → Payment. Deterministic rules decide the verdict, not AI guesses.",
  },
  {
    title: "The family gets one clear line",
    body: "Genuine: “Courier, nothing to pay.” Scam: the call ends, the scammer's UPI ID is captured, and the family is alerted.",
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="mx-auto mt-28 max-w-6xl px-5">
      <h2 id="how-title" className="font-serif text-4xl tracking-tight sm:text-5xl">How Saathi works</h2>
      <ol className="mt-10 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="bg-white p-7">
            <p className="text-sm text-muted">Step {i + 1}</p>
            <h3 className="mt-3 text-xl font-medium tracking-tight">{s.title}</h3>
            <p className="mt-2 text-[16px] leading-relaxed text-muted">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
