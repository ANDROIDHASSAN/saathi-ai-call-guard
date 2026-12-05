import { CheckBox } from "@/components/CheckBox";
import { CallFeed } from "@/components/CallFeed";
import { HowItWorks } from "@/components/HowItWorks";
import { LiveCall } from "@/components/LiveCall";
import { NewNumber } from "@/components/NewNumber";
import { SAFETY_FACTS } from "@/lib/scamRules";

export default function Home() {
  return (
    <main id="main" className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-8">
      <header>
        <p className="text-lg font-semibold text-blue-800">Saathi · AI call guard for elderly parents</p>
        <h1 className="mt-2 text-4xl font-extrabold leading-tight">
          The scammer talks to Saathi, not to your parents.
        </h1>
        <p className="mt-3 text-xl text-slate-800">
          Saathi answers unknown calls before your mother or father does. Family always rings through.
          Fake police, &ldquo;digital arrest&rdquo; and cloned-voice calls are stopped before a single word reaches them.
          Works on any phone — no app needed.
        </p>
      </header>

      <LiveCall />
      <CallFeed />
      <NewNumber />
      <CheckBox />
      <HowItWorks />

      <section aria-labelledby="facts-title" className="rounded-2xl border-2 border-slate-300 bg-white p-6">
        <h2 id="facts-title" className="text-2xl font-bold">Five facts that stop most scams</h2>
        <ul className="mt-3 list-disc pl-6 text-lg">
          {SAFETY_FACTS.map((f) => <li key={f} className="mt-1">{f}</li>)}
        </ul>
      </section>

      <footer className="pb-8 text-base text-slate-700">
        Emergency: lost money to a scam? Call <a className="font-bold underline" href="tel:1930">1930</a> now ·
        Report at <a className="font-bold underline" href="https://cybercrime.gov.in" rel="noopener noreferrer" target="_blank">cybercrime.gov.in</a>
      </footer>
    </main>
  );
}
