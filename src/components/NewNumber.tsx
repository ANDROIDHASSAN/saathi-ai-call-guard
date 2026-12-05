const POINTS: readonly { title: string; body: string }[] = [
  {
    title: "Blocklists lose to a fresh SIM",
    body: "Spam apps flag a number only after many reports. A scammer with a brand-new number starts with a clean record.",
  },
  {
    title: "Saathi judges the script, not the number",
    body: "Every scam must claim authority, create fear, isolate the victim and ask for money. A new number cannot hide that script.",
  },
  {
    title: "The money trail outlives the SIM",
    body: "Scammers change numbers cheaply but reuse mule UPI IDs. Every UPI ID given to Saathi is remembered for “Check before you pay”.",
  },
  {
    title: "Caller ID still adds signal",
    body: "A foreign number claiming to be Indian police, or a “bank” calling from a personal mobile, raises the alarm on its own.",
  },
];

export function NewNumber() {
  return (
    <section aria-labelledby="newnum-title" className="mx-auto mt-28 max-w-6xl px-5">
      <h2 id="newnum-title" className="max-w-2xl font-serif text-4xl tracking-tight sm:text-5xl">
        What if the scammer uses a new number?
      </h2>
      <dl className="mt-10 grid gap-x-12 sm:grid-cols-2">
        {POINTS.map((p) => (
          <div key={p.title} className="border-t border-line py-6">
            <dt className="text-xl font-medium tracking-tight">{p.title}</dt>
            <dd className="mt-2 text-[16px] leading-relaxed text-muted">{p.body}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
