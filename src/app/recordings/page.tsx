import type { Metadata } from "next";
import { RecordingList } from "@/components/RecordingList";

export const metadata: Metadata = { title: "Recordings · Saathi" };

export default function RecordingsPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 pt-14">
      <h1 className="font-serif text-5xl tracking-tight sm:text-6xl">Recordings</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        Every live call with the agent, with its verdict and transcript. Recordings stay in this browser and are never uploaded.
        The caller is told the call is recorded.
      </p>
      <div className="mt-10">
        <RecordingList />
      </div>
    </div>
  );
}
