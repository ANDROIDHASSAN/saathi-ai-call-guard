/** Text-to-speech proxy: speaks only allow-listed demo lines, so the server key cannot be used as a free TTS. */
import { NextResponse } from "next/server";
import { z } from "zod";
import { allow, clientKey } from "@/lib/rateLimit";
import { VOICES, isAllowedLine, type Voice } from "@/lib/voiceLines";

const TtsRequest = z.object({
  voice: z.enum(Object.keys(VOICES) as [Voice, ...Voice[]]),
  text: z.string().min(1).max(500),
});

const SarvamResponse = z.object({ audios: z.array(z.string()).min(1) });

/** Lines are fixed, so each is synthesised once per server instance. */
const cache = new Map<string, Buffer>();

async function synthesise(voice: Voice, text: string, key: string): Promise<Buffer | null> {
  const res = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "api-subscription-key": key, "content-type": "application/json" },
    body: JSON.stringify({ text, target_language_code: "en-IN", model: "bulbul:v3", speaker: VOICES[voice] }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) return null;
  const parsed = SarvamResponse.safeParse(await res.json());
  return parsed.success ? Buffer.from(parsed.data.audios[0] ?? "", "base64") : null;
}

/** Speaks one demo line with a Sarvam voice. 503 tells the browser to use its own voice instead. */
export async function POST(req: Request): Promise<Response> {
  if (!allow(`tts:${clientKey(req.headers)}`, 60)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  const parsed = TtsRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !isAllowedLine(parsed.data.voice, parsed.data.text)) {
    return NextResponse.json({ error: "Unknown line" }, { status: 400 });
  }
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) return NextResponse.json({ error: "Voice not configured" }, { status: 503 });

  const { voice, text } = parsed.data;
  const id = `${voice}|${text}`;
  let audio = cache.get(id);
  if (!audio) {
    audio = (await synthesise(voice, text, key).catch(() => null)) ?? undefined;
    if (!audio) return NextResponse.json({ error: "Voice unavailable" }, { status: 503 });
    cache.set(id, audio);
  }
  return new Response(new Uint8Array(audio), {
    headers: { "content-type": "audio/wav", "cache-control": "private, max-age=86400" },
  });
}
