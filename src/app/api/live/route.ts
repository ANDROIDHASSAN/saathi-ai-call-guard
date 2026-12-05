/** Live browser call API: issues a short-lived LiveKit token and dispatches the Saathi agent into a capped room. */
import { NextResponse } from "next/server";
import { AccessToken, RoomAgentDispatch, RoomConfiguration, RoomServiceClient } from "livekit-server-sdk";
import { allow, clientKey } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

/** Hard cap on one browser call with the agent. The client stops at this too. */
const MAX_CALL_SECONDS = 180;

/**
 * Starts a browser call with the same LiveKit agent that answers phone calls. No sign-in, so judges
 * can try it: each IP gets 3 calls a minute and every room is deleted after 3 minutes.
 */
export async function POST(req: Request): Promise<NextResponse> {
  if (!allow(`live:${clientKey(req.headers)}`, 3)) {
    return NextResponse.json({ error: "Too many calls. Please wait a minute." }, { status: 429 });
  }
  const url = process.env.LIVEKIT_URL?.trim();
  const key = process.env.LIVEKIT_API_KEY?.trim();
  const secret = process.env.LIVEKIT_API_SECRET?.trim();
  if (!url || !key || !secret) {
    return NextResponse.json({ error: "Live agent is not configured. Try a demo scenario." }, { status: 503 });
  }

  const room = `web-${crypto.randomUUID().slice(0, 12)}`;
  const at = new AccessToken(key, secret, { identity: `caller-${crypto.randomUUID().slice(0, 8)}`, name: "Web caller", ttl: "5m" });
  at.addGrant({ room, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: true });
  at.roomConfig = new RoomConfiguration({
    agents: [new RoomAgentDispatch({ agentName: "saathi" })],
    emptyTimeout: 30,
    maxParticipants: 2,
  });

  // Server-side backstop for the time limit, even if the browser never hangs up.
  const rooms = new RoomServiceClient(url.replace(/^ws/, "http"), key, secret);
  setTimeout(() => void rooms.deleteRoom(room).catch(() => undefined), (MAX_CALL_SECONDS + 5) * 1000).unref();

  return NextResponse.json({ url, token: await at.toJwt(), maxSeconds: MAX_CALL_SECONDS });
}
