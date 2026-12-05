"use client";

/** Plays demo lines with cached server TTS clips and falls back to the browser's speech synthesis. */
import { speak, stopSpeaking } from "./speech";
import type { Voice } from "./voiceLines";

const clips = new Map<string, Promise<Blob | null>>();
let ctx: AudioContext | null = null;
let current: { audio: HTMLAudioElement; done: () => void } | null = null;

/** Starts fetching a line's audio so it is ready before it is needed. */
export function prefetch(voice: Voice, text: string): Promise<Blob | null> {
  const key = `${voice}|${text}`;
  let clip = clips.get(key);
  if (!clip) {
    clip = fetch("/api/tts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ voice, text }),
    })
      .then((r) => (r.ok ? r.blob() : null))
      .catch(() => null);
    clips.set(key, clip);
  }
  return clip;
}

/** Speaks a line with its Sarvam voice and drives the orb from the audio. Falls back to the browser voice. */
export async function say(voice: Voice, text: string, onLevel: (level: number) => void): Promise<void> {
  const blob = await prefetch(voice, text);
  if (!blob) return speak(text, voice === "saathi" ? 1 : 0.7);

  ctx ??= new AudioContext();
  await ctx.resume();
  const audio = new Audio(URL.createObjectURL(blob));
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  ctx.createMediaElementSource(audio).connect(analyser);
  analyser.connect(ctx.destination);
  const data = new Uint8Array(analyser.fftSize);

  await new Promise<void>((resolve) => {
    let raf = 0;
    const done = (): void => {
      cancelAnimationFrame(raf);
      URL.revokeObjectURL(audio.src);
      onLevel(0);
      current = null;
      resolve();
    };
    const tick = (): void => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += ((v - 128) / 128) ** 2;
      onLevel(Math.min(1, Math.sqrt(sum / data.length) * 4));
      raf = requestAnimationFrame(tick);
    };
    audio.onended = done;
    audio.onerror = done;
    current = { audio, done };
    audio.play().then(tick, done);
  });
}

/** Stops whatever is speaking right now. */
export function hush(): void {
  stopSpeaking();
  if (current) {
    current.audio.pause();
    current.done();
  }
}
