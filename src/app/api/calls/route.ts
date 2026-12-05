/**
 * Call log API. POST: the phone agent reports a screened call (Bearer secret, Zod-validated,
 * verdict re-derived by the Stage Tracker, numbers masked). GET: the family dashboard reads the log.
 */
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { CallReport } from "@/lib/schemas";
import { analyzeTranscript } from "@/lib/stageTracker";
import { addCall, listCalls } from "@/lib/callStore";
import { mask } from "@/lib/extractors";
import { allow, clientKey } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

function authorised(req: Request): boolean {
  const secret = process.env.AGENT_SECRET?.trim();
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secret || given.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(secret));
}

/** Family dashboard feed. Numbers are already masked at write time. */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ calls: listCalls() });
}

/** The phone agent reports each screened call here. The server, not the model, decides the verdict. */
export async function POST(req: Request): Promise<NextResponse> {
  if (!allow(clientKey(req.headers), 60)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  if (!authorised(req)) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }
  const parsed = CallReport.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report" }, { status: 400 });
  }

  const r = parsed.data;
  const analysis = analyzeTranscript(r.transcript, {
    fromFamilyNumber: r.fromFamilyNumber,
    callerNumber: r.callerNumber,
  });
  const call = {
    id: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    caller: mask(r.callerNumber),
    claimedIdentity: r.claimedIdentity,
    summary: analysis.reasons[0] ?? "No scam pattern detected.",
    analysis,
    source: r.source,
  };
  addCall(call);
  return NextResponse.json({ verdict: analysis.verdict, id: call.id }, { status: 201 });
}
