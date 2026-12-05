import { NextResponse } from "next/server";
import { CheckRequest } from "@/lib/schemas";
import { analyzeTranscript } from "@/lib/stageTracker";
import { findIndicator } from "@/lib/callStore";
import { allow, clientKey } from "@/lib/rateLimit";
import { mask } from "@/lib/extractors";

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
  const candidates = [text.trim(), ...analysis.indicators.map((i) => i.value)];
  const knownScams = [...new Set(candidates)].flatMap((value) =>
    findIndicator(value).map((call) => ({
      value: value.includes("@") ? value : mask(value),
      claimedIdentity: call.claimedIdentity,
      receivedAt: call.receivedAt,
    })),
  );

  const verdict = knownScams.length > 0 ? "scam" : analysis.verdict;
  return NextResponse.json({ verdict, analysis, knownScams });
}
