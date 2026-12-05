import { describe, expect, it } from "vitest";
import { addCall, findIndicator, sanitiseIndicators } from "@/lib/callStore";
import { analyzeTranscript } from "@/lib/stageTracker";
import { allow, clientKey } from "@/lib/rateLimit";
import { CallReport, CheckRequest } from "@/lib/schemas";

describe("stored indicators", () => {
  it("keeps UPI IDs readable but masks phones and account numbers", () => {
    const out = sanitiseIndicators([
      { kind: "upi", value: "fraud@ybl" },
      { kind: "phone", value: "9876543210" },
      { kind: "account", value: "123456789012" },
    ]);
    expect(out[0]?.value).toBe("fraud@ybl");
    expect(out[1]?.value).toBe("••••••3210");
    expect(out[2]?.value).not.toContain("1234");
  });

  it("matches scammer UPI IDs but never phone numbers (no enumeration oracle)", () => {
    const analysis = analyzeTranscript("Police here, do not tell anyone, pay to trap.test@okaxis or call 9812345670", {
      fromFamilyNumber: false,
    });
    addCall({
      id: "t1", receivedAt: new Date(0).toISOString(), caller: "••••5670",
      claimedIdentity: "Police", summary: "", analysis, source: "web",
    });
    expect(findIndicator("trap.test@okaxis")).toHaveLength(1);
    expect(findIndicator("9812345670")).toHaveLength(0);
  });
});

describe("rate limiting", () => {
  it("blocks after the limit within one window and resets after it", () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i += 1) expect(allow("ip-a", 3, t)).toBe(true);
    expect(allow("ip-a", 3, t)).toBe(false);
    expect(allow("ip-a", 3, t + 61_000)).toBe(true);
  });

  it("ignores the spoofable left-most X-Forwarded-For hop", () => {
    expect(clientKey(new Headers({ "x-forwarded-for": "6.6.6.6, 10.0.0.1" }))).toBe("10.0.0.1");
    expect(clientKey(new Headers({ "x-real-ip": "1.2.3.4", "x-forwarded-for": "6.6.6.6" }))).toBe("1.2.3.4");
  });
});

describe("input validation", () => {
  it("rejects empty and oversized check input", () => {
    expect(CheckRequest.safeParse({ text: " " }).success).toBe(false);
    expect(CheckRequest.safeParse({ text: "x".repeat(4001) }).success).toBe(false);
  });

  it("rejects call reports with a malformed caller number", () => {
    expect(CallReport.safeParse({ callerNumber: "abc", transcript: "hi" }).success).toBe(false);
  });
});
