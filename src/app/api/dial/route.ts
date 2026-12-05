/** "Call my phone" API: the Saathi agent dials a consenting visitor, behind per-IP, per-number and site-wide caps. */
import { NextResponse } from "next/server";
import { AgentDispatchClient, RoomServiceClient } from "livekit-server-sdk";
import { allowDial, allowGlobal, clientKey } from "@/lib/rateLimit";
import { DialRequest } from "@/lib/schemas";

export const dynamic = "force-dynamic";

/** Hard cap on one phone call; the agent hangs up on its own timer too. */
const MAX_CALL_SECONDS = 240;
const TEN_MINUTES = 10 * 60_000;
const HOUR = 60 * 60_000;

/**
 * "Call my phone": the Saathi agent dials the visitor's number, no sign-in. Every call costs real
 * telephony money and rings a real person, so three limits apply: 2 per IP per 10 minutes, 1 per
 * number per 10 minutes, and 30 per hour for the whole site.
 * ponytail: limits live in one instance's memory; move them to Redis if deployed with >1 instance.
 */
export async function POST(req: Request): Promise<NextResponse> {
  const parsed = DialRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  }
  const phone = parsed.data.phone;

  const url = process.env.LIVEKIT_URL?.trim();
  const key = process.env.LIVEKIT_API_KEY?.trim();
  const secret = process.env.LIVEKIT_API_SECRET?.trim();
  if (!url || !key || !secret) {
    return NextResponse.json({ error: "Phone calls are not configured. Try the live call in the browser." }, { status: 503 });
  }

  if (!allowDial(`dial:${clientKey(req.headers)}`, 2, Date.now(), TEN_MINUTES) || !allowDial(`dial-to:${phone}`, 1, Date.now(), TEN_MINUTES)) {
    return NextResponse.json({ error: "A call was just placed. Please wait 10 minutes before the next one." }, { status: 429 });
  }
  if (!allowGlobal("dial:all", 30, Date.now(), HOUR)) {
    return NextResponse.json({ error: "The demo line is busy. Please try again later." }, { status: 429 });
  }

  const host = url.replace(/^ws/, "http");
  const room = `dial-${crypto.randomUUID().slice(0, 12)}`;
  const rooms = new RoomServiceClient(host, key, secret);
  try {
    await rooms.createRoom({ name: room, emptyTimeout: 60, maxParticipants: 2 });
    // The agent reads phone_number from the job metadata and dials it over the outbound SIP trunk.
    await new AgentDispatchClient(host, key, secret).createDispatch(room, "saathi", {
      metadata: JSON.stringify({ phone_number: phone }),
    });
  } catch {
    return NextResponse.json({ error: "Could not place the call. Please try again." }, { status: 502 });
  }
  setTimeout(() => void rooms.deleteRoom(room).catch(() => undefined), (MAX_CALL_SECONDS + 30) * 1000).unref();

  return NextResponse.json({ ok: true, to: `••••••${phone.slice(-4)}` });
}
