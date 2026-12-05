/**
 * Minimal typings for the browser Web Speech API (not in TypeScript's DOM lib).
 * Chrome exposes it as webkitSpeechRecognition.
 */
export interface SpeechResultAlternative {
  readonly transcript: string;
}

export interface SpeechResult {
  readonly isFinal: boolean;
  readonly 0: SpeechResultAlternative;
}

export interface SpeechResultEvent {
  readonly resultIndex: number;
  readonly results: ArrayLike<SpeechResult>;
}

export interface Recognizer {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
}

type RecognizerCtor = new () => Recognizer;

export function createRecognizer(): Recognizer | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognizerCtor; webkitSpeechRecognition?: RecognizerCtor };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

/** Speaks a line with the browser's voice, preferring an Indian English voice. */
export function speak(text: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang === "en-IN");
  if (voice) u.voice = voice;
  u.lang = "en-IN";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}
