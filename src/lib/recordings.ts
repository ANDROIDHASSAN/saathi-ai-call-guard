/**
 * Call recordings, stored only in this browser (IndexedDB). Nothing is uploaded to the server.
 */
import type { Stage } from "./scamRules";
import type { Verdict } from "./stageTracker";

export interface TranscriptLine {
  readonly who: "saathi" | "caller";
  readonly text: string;
}

export interface Recording {
  readonly id: string;
  readonly createdAt: string;
  readonly title: string;
  readonly durationMs: number;
  readonly verdict: Verdict;
  readonly stagesReached: Stage[];
  readonly reasons: string[];
  readonly transcript: TranscriptLine[];
  readonly audio: Blob;
}

const DB = "saathi";
const STORE = "recordings";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveRecording(r: Recording): Promise<void> {
  await run("readwrite", (s) => s.put(r));
}

export async function listRecordings(): Promise<Recording[]> {
  const all = await run<Recording[]>("readonly", (s) => s.getAll());
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function deleteRecording(id: string): Promise<void> {
  await run("readwrite", (s) => s.delete(id));
}

/** 75_000 → "1:15" */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
