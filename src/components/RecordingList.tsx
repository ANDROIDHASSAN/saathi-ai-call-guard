"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteRecording, formatDuration, listRecordings, type Recording } from "@/lib/recordings";
import { Orb, type OrbPalette } from "./Orb";
import { StageBar } from "./StageBar";
import { VerdictBadge } from "./VerdictBadge";

const PALETTE: Record<Recording["verdict"], OrbPalette> = { scam: "dusk", suspicious: "ember", genuine: "sage" };

function RecordingRow({ r, onDelete }: { readonly r: Recording; readonly onDelete: () => void }) {
  const [url, setUrl] = useState("");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const u = URL.createObjectURL(r.audio);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [r.audio]);

  const when = new Date(r.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <li className="rounded-3xl border border-line p-5 sm:p-6">
      <div className="flex flex-wrap items-start gap-4">
        <Orb palette={PALETTE[r.verdict]} size={52} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-medium">&ldquo;{r.title}&rdquo;</p>
          <p className="text-[15px] text-muted">{when} · {formatDuration(r.durationMs)}</p>
        </div>
        <VerdictBadge verdict={r.verdict} />
      </div>
      {url && <audio controls src={url} className="mt-4 w-full" aria-label={`Recording from ${when}`} />}
      <div className="mt-4"><StageBar reached={r.stagesReached} /></div>
      <details className="mt-4 text-[16px]">
        <summary className="cursor-pointer text-muted hover:text-ink">Transcript and reasons</summary>
        <ol className="mt-3 flex flex-col gap-1.5">
          {r.transcript.map((l, i) => (
            <li key={`${i}-${l.text}`}><span className="font-medium">{l.who === "saathi" ? "Saathi" : "Caller"}:</span> {l.text}</li>
          ))}
        </ol>
        {r.reasons.length > 0 && <ul className="mt-3 list-disc pl-5 text-stone-700">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul>}
      </details>
      <div className="mt-4 flex flex-wrap gap-2">
        {url && (
          <a href={url} download={`saathi-call-${r.createdAt.slice(0, 19).replaceAll(":", "-")}.webm`} className="rounded-full border border-line px-4 py-2 text-[15px] hover:bg-paper">
            Download
          </a>
        )}
        {confirming ? (
          <>
            <button type="button" onClick={onDelete} className="rounded-full bg-red-700 px-4 py-2 text-[15px] text-white">Yes, delete</button>
            <button type="button" onClick={() => setConfirming(false)} className="rounded-full px-4 py-2 text-[15px] hover:bg-paper">Cancel</button>
          </>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="rounded-full px-4 py-2 text-[15px] text-muted hover:bg-paper">Delete</button>
        )}
      </div>
    </li>
  );
}

/** Live calls recorded in the browser. They stay in this browser's storage and are never uploaded. */
export function RecordingList() {
  const [items, setItems] = useState<Recording[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    listRecordings().then(setItems, () => setError("This browser cannot store recordings (private mode?)."));
  }, []);

  async function remove(id: string): Promise<void> {
    await deleteRecording(id);
    setItems((prev) => prev?.filter((r) => r.id !== id) ?? null);
  }

  if (error) return <p role="alert" className="text-lg text-red-800">{error}</p>;
  if (!items) return <p className="text-muted">Loading recordings…</p>;
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl bg-paper px-6 py-16 text-center">
        <Orb palette="pearl" size={120} />
        <p className="mt-6 text-xl font-medium">No recordings yet</p>
        <p className="mt-2 max-w-md text-muted">Start a live call with the agent. When it ends, the recording and transcript are saved here.</p>
        <Link href="/agent" className="mt-6 rounded-full bg-ink px-6 py-3 text-white hover:bg-stone-800">Start a live call</Link>
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-4">
      {items.map((r) => <RecordingRow key={r.id} r={r} onDelete={() => void remove(r.id)} />)}
    </ul>
  );
}
