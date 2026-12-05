"use client";

/** Browser side of a live call: joins the LiveKit room, plays the agent's audio and streams transcript lines. */
import { Room, RoomEvent, Track, type RemoteTrack } from "livekit-client";
import type { TranscriptLine } from "./recordings";

export interface LiveHandlers {
  /** A transcript segment was added or grew. `final` is true once the speaker finished it. */
  readonly onLine: (segmentId: string, line: TranscriptLine, final: boolean) => void;
  readonly onLevel: (level: number) => void;
  readonly onEnd: () => void;
}

export interface LiveCall {
  readonly maxSeconds: number;
  /** Mutes or unmutes the caller's mic (the agent stops hearing it, and the recording goes silent). */
  readonly setMuted: (muted: boolean) => Promise<void>;
  /** Hangs up and returns the recording of both voices. */
  readonly stop: () => Promise<Blob | null>;
}

/** Joins a fresh room with the Saathi LiveKit agent, publishes the mic and records the whole call. */
export async function connectAgent(h: LiveHandlers): Promise<LiveCall> {
  const res = await fetch("/api/live", { method: "POST" });
  const body = (await res.json().catch(() => ({}))) as { url?: string; token?: string; maxSeconds?: number; error?: string };
  if (!res.ok || !body.url || !body.token) throw new Error(body.error ?? "Could not start the call.");

  const room = new Room();
  const ctx = new AudioContext();
  const mix = ctx.createMediaStreamDestination();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  const addToMix = (track: MediaStreamTrack): void => {
    const src = ctx.createMediaStreamSource(new MediaStream([track]));
    src.connect(mix);
    src.connect(analyser);
  };

  room.registerTextStreamHandler("lk.transcription", async (reader, { identity }) => {
    const who: TranscriptLine["who"] = identity === room.localParticipant.identity ? "caller" : "saathi";
    const id = reader.info.attributes?.["lk.segment_id"] ?? reader.info.id;
    let text = "";
    try {
      for await (const chunk of reader) {
        text += chunk;
        h.onLine(id, { who, text }, false);
      }
    } catch {
      return; // Hanging up mid-sentence cuts the stream; keep what was already shown.
    }
    h.onLine(id, { who, text }, who === "saathi" || reader.info.attributes?.["lk.transcription_final"] === "true");
  });
  room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
    if (track.kind !== Track.Kind.Audio) return;
    const el = track.attach();
    el.hidden = true;
    document.body.appendChild(el);
    addToMix(track.mediaStreamTrack);
  });
  room.on(RoomEvent.Disconnected, () => h.onEnd());

  try {
    await room.connect(body.url, body.token);
    await room.localParticipant.setMicrophoneEnabled(true);
    await ctx.resume();
  } catch (e) {
    await room.disconnect();
    await ctx.close();
    throw e;
  }
  const mic = room.localParticipant.getTrackPublication(Track.Source.Microphone)?.track?.mediaStreamTrack;
  if (mic) addToMix(mic);

  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(mix.stream);
  recorder.ondataavailable = (e) => chunks.push(e.data);
  recorder.start(1000);

  const data = new Uint8Array(analyser.fftSize);
  let raf = 0;
  const tick = (): void => {
    analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (const v of data) sum += ((v - 128) / 128) ** 2;
    h.onLevel(Math.min(1, Math.sqrt(sum / data.length) * 4));
    raf = requestAnimationFrame(tick);
  };
  tick();

  return {
    maxSeconds: body.maxSeconds ?? 180,
    setMuted: async (muted) => {
      await room.localParticipant.setMicrophoneEnabled(!muted);
    },
    stop: async () => {
      cancelAnimationFrame(raf);
      h.onLevel(0);
      const stopped = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });
      if (recorder.state !== "inactive") recorder.stop();
      await stopped;
      await room.disconnect();
      room.remoteParticipants.forEach((p) => p.audioTrackPublications.forEach((pub) => pub.track?.detach().forEach((el) => el.remove())));
      await ctx.close();
      return chunks.length ? new Blob(chunks, { type: recorder.mimeType }) : null;
    },
  };
}
