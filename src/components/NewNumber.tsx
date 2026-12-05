const POINTS: readonly { title: string; body: string }[] = [
  {
    title: "Blocklists lose to a fresh SIM",
    body: "Spam-number apps flag a number only after many people report it. A scammer with a brand-new number starts with a clean record.",
  },
  {
    title: "Saathi judges the script, not the number",
    body: "Every scam must claim authority, create fear, isolate the victim and ask for money. A new number cannot hide that script — so the first call from it is caught.",
  },
  {
    title: "The money trail outlives the SIM",
    body: "Scammers change numbers cheaply but reuse mule UPI IDs. Every UPI ID a scammer gives Saathi is remembered, so “Check before you pay” catches it from any number.",
  },
  {
    title: "Caller ID still adds signal",
    body: "A foreign number claiming to be Indian police, or a “bank” calling from a personal mobile instead of a 1600-series number, raises the alarm on its own.",
  },
];

export function NewNumber() {
  return (
    <section aria-labelledby="newnum-title" className="rounded-2xl border-2 border-slate-300 bg-white p-6">
      <h2 id="newnum-title" className="text-2xl font-bold">What if the scammer uses a new number?</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {POINTS.map((p) => (
          <div key={p.title} className="rounded-xl bg-slate-100 p-4">
            <h3 className="text-xl font-bold">{p.title}</h3>
            <p className="mt-1 text-lg text-slate-800">{p.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
