/**
 * Every line the demo can speak, and who speaks it. /api/tts only voices lines from this list,
 * so the Sarvam key cannot be used as a free text-to-speech service.
 */
import { SCENARIOS, type Scenario } from "./demoData";
import type { Verdict } from "./stageTracker";

/** Persona → Sarvam bulbul:v3 speaker. */
export const VOICES = {
  saathi: "priya",
  officer: "kabir",
  son: "rohan",
  agent: "amit",
  driver: "sunny",
  courier: "aditya",
} as const;

export type Voice = keyof typeof VOICES;

export const GREETING =
  "Namaste. This is Saathi, an AI call assistant answering for Kamla ji. This call is recorded. May I know your name, and what this call is about?";
export const SCAM_LINE =
  "This call matches a known scam pattern, so I am ending it now. Kamla ji will not be making any payment. Goodbye.";
export const CLOSING: Record<Verdict, string> = {
  genuine: "Thank you. I will pass your message to Kamla ji.",
  suspicious: "Thank you. Kamla ji's family will call you back on an official number.",
  scam: SCAM_LINE,
};

/** Saathi's goodbye lines. When the live agent says one, the browser hangs up even if the room stays open. */
export const GOODBYE = /\b(ending (it|this call|the call)|end (this|the) call|goodbye|good bye)\b/i;
export const GOODBYE_GRACE_MS = 1500;

const SCENARIO_VOICE: Record<string, Voice> = {
  "digital-arrest": "officer",
  "cloned-son": "son",
  "fake-amazon": "agent",
  "uber-genuine": "driver",
  "courier-genuine": "courier",
};

export function scenarioVoice(s: Scenario): Voice {
  return SCENARIO_VOICE[s.id] ?? "agent";
}

/** A scenario transcript as the sentences the caller speaks one by one. */
export function scenarioLines(s: Scenario): string[] {
  return s.transcript.split(/(?<=[.!?])\s+/);
}

const ALLOWED = new Set<string>([
  ...[GREETING, SCAM_LINE, ...Object.values(CLOSING)].map((t) => `saathi|${t}`),
  ...SCENARIOS.flatMap((s) => scenarioLines(s).map((t) => `${scenarioVoice(s)}|${t}`)),
]);

export function isAllowedLine(voice: Voice, text: string): boolean {
  return ALLOWED.has(`${voice}|${text}`);
}
