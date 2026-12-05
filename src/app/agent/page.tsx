import type { Metadata } from "next";
import { AgentStudio } from "@/components/AgentStudio";

export const metadata: Metadata = { title: "Agent · Saathi" };

export default function AgentPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <h1 className="font-serif text-5xl tracking-tight sm:text-6xl">Meet the agent</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        Saathi picks up unknown calls for Kamla ji. Be the caller yourself, or play a real scam script and watch it get stopped.
      </p>
      <div className="mt-10">
        <AgentStudio />
      </div>
    </div>
  );
}
