/** "Check before you pay" API: rate-limited, Zod-validated, verdict from the deterministic Stage Tracker. */
import { NextResponse } from "next/server";
import { CheckRequest } from "@/lib/schemas";
import { analyzeTranscript } from "@/lib/stageTracker";
import { findIndicator } from "@/lib/callStore";
import { allow, clientKey } from "@/lib/rateLimit";

/** "Check before you pay": analyse pasted text and look up any UPI ID / number in the scam log. */
export async function POST(req: Request): Promise<NextResponse> {
  if (!allow(clientKey(req.headers))) {
    return NextResponse.json({ error: "Too many requests. Please wait a minute." }, { status: 429 });
  }
  const parsed = CheckRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const { text } = parsed.data;
  const analysis = analyzeTranscript(text, { fromFamilyNumber: false });
  const candidates = analysis.indicators.filter((i) => i.kind === "upi" || i.kind === "url").map((i) => i.value);
  const knownScams = [...new Set(candidates)].flatMap((value) =>
    findIndicator(value).slice(0, 1).map((call) => ({ value, claimedIdentity: call.claimedIdentity })),
  );

  const verdict = knownScams.length > 0 ? "scam" : analysis.verdict;
  return NextResponse.json({ verdict, analysis, knownScams });
}
