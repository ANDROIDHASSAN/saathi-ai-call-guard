import Link from "next/link";
import { Orb, type OrbPalette } from "@/components/Orb";
import { AgentStudio } from "@/components/AgentStudio";
import { CallMe } from "@/components/CallMe";
import { HowItWorks } from "@/components/HowItWorks";
import { NewNumber } from "@/components/NewNumber";
import { SAFETY_FACTS } from "@/lib/scamRules";

const PILLARS: readonly { palette: OrbPalette; title: string; body: string; links: readonly { href: string; label: string }[] }[] = [
  {
    palette: "iris",
    title: "Answers before your parents do",
    body: "Unknown calls forward to Saathi's number. It greets the caller, says it is an AI assistant, and listens in any Indian language.",
    links: [{ href: "/agent", label: "Talk to the agent" }],
  },
  {
    palette: "ember",
    title: "Scam Stage Tracker",
    body: "Rules, not AI guesses, decide. Authority → Fear → Isolation → Payment. One OTP, PIN or screen-share ask is enough to block.",
    links: [{ href: "/check", label: "Check before you pay" }],
  },
  {
    palette: "sage",
    title: "Family stays in the loop",
    body: "Every screened call lands in one place with a plain verdict, the stage reached and any scammer UPI ID captured.",
    links: [
      { href: "/dashboard", label: "Open the call log" },
      { href: "/recordings", label: "Listen to recordings" },
    ],
  },
];

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="aura absolute inset-0 -z-10" aria-hidden="true" />
        <div className="mx-auto flex max-w-4xl flex-col items-center px-5 pb-20 pt-20 text-center sm:pt-28">
          <p className="rounded-full border border-indigo-200 bg-white/70 px-4 py-1.5 text-[15px] text-indigo-800">
            AI call guard for elderly parents
          </p>
          <h1 className="mt-8 font-serif text-5xl leading-[1.02] tracking-tight sm:text-7xl">
            The scammer talks to Saathi, not to your parents.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-stone-700 sm:text-xl">
            Saathi answers unknown calls first. Family always rings through. Fake police, &ldquo;digital arrest&rdquo; and
            cloned-voice calls end before a single word reaches them. Works on any phone, no app needed.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href="#talk" className="rounded-full bg-[#1c1d33] px-7 py-3.5 text-lg font-medium text-white hover:bg-black">
              Try the agent
            </Link>
            <Link href="/dashboard" className="rounded-full border border-line bg-white px-7 py-3.5 text-lg hover:bg-paper">
              See the call log
            </Link>
          </div>
        </div>
      </section>

      <section id="talk" aria-labelledby="talk-title" className="mx-auto max-w-6xl scroll-mt-20 px-5">
        <h2 id="talk-title" className="text-center font-serif text-4xl tracking-tight sm:text-5xl">Talk to Saathi</h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-lg text-muted">
          Press play on &ldquo;Live call&rdquo; and try to scam the real agent, or play a recorded scam script. No sign-in needed.
        </p>
        <div className="mt-10">
          <AgentStudio />
        </div>
        <CallMe />
      </section>

      <a
        href="#talk"
        className="fixed bottom-5 right-5 z-30 flex items-center gap-3 rounded-full border border-line bg-white py-2 pl-2 pr-5 text-[16px] font-medium shadow-lg hover:bg-paper"
      >
        <Orb palette="ember" size={36} />
        Talk to Saathi
      </a>

      <section aria-labelledby="pillars-title" className="mx-auto mt-28 max-w-6xl px-5">
        <h2 id="pillars-title" className="text-center font-serif text-4xl tracking-tight sm:text-5xl">
          One guard, three layers
        </h2>
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {PILLARS.map((p) => (
            <article key={p.title} className="flex flex-col">
              <div className="grid h-52 place-items-center overflow-hidden rounded-3xl bg-paper">
                <Orb palette={p.palette} size={132} />
              </div>
              <h3 className="mt-6 text-2xl font-medium tracking-tight">{p.title}</h3>
              <p className="mt-2 text-[17px] leading-relaxed text-muted">{p.body}</p>
              <ul className="mt-4 border-t border-line">
                {p.links.map((l) => (
                  <li key={l.href} className="border-b border-line">
                    <Link href={l.href} className="flex items-center justify-between py-3.5 text-[17px] hover:text-stone-600">
                      {l.label}
                      <span aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <HowItWorks />
      <NewNumber />

      <section aria-labelledby="facts-title" className="mx-auto mt-24 max-w-6xl px-5">
        <div className="rounded-3xl bg-paper p-8 sm:p-12">
          <h2 id="facts-title" className="font-serif text-4xl tracking-tight">Five facts that stop most scams</h2>
          <ol className="mt-6 divide-y divide-line">
            {SAFETY_FACTS.map((f, i) => (
              <li key={f} className="flex gap-6 py-4 text-lg">
                <span className="w-6 shrink-0 text-muted">{i + 1}</span>
                {f}
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
