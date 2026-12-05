import { describe, expect, it } from "vitest";
import { classifyNumber } from "@/lib/services";
import { analyzeTranscript } from "@/lib/stageTracker";

const stranger = { fromFamilyNumber: false };

describe("everyday services", () => {
  it("lets a genuine Uber pickup call through and names the service", () => {
    const a = analyzeTranscript("I am your Uber driver, waiting at the main gate", stranger);
    expect(a.verdict).toBe("genuine");
    expect(a.service).toBe("Uber");
  });

  it("lets a genuine Swiggy delivery call through", () => {
    expect(analyzeTranscript("Swiggy delivery, I am at your door with the food", stranger).verdict).toBe("genuine");
  });

  it("blocks an 'Amazon refund' that asks for the OTP on the call", () => {
    const a = analyzeTranscript("Calling from Amazon, tell me the OTP to credit your refund", stranger);
    expect(a.verdict).toBe("scam");
    expect(a.reasons.join(" ")).toMatch(/never on a phone call/);
  });

  it("blocks a fake courier asking for a re-delivery fee by UPI", () => {
    const a = analyzeTranscript("This is Blue Dart, pay the processing fee on UPI to get your parcel", stranger);
    expect(a.verdict).toBe("scam");
  });

  it("blocks a 'bank' call asking for the CVV", () => {
    expect(analyzeTranscript("HDFC bank here, confirm your CVV to stop the block", stranger).verdict).toBe("scam");
  });

  it("marks a 'bank' call from a personal mobile as suspicious", () => {
    const a = analyzeTranscript("Hello, this is SBI regarding your account", { fromFamilyNumber: false, callerNumber: "+919812345678" });
    expect(a.verdict).toBe("suspicious");
  });

  it("blocks an Indian 'police officer' calling from a foreign number", () => {
    const a = analyzeTranscript("This is Mumbai police", { fromFamilyNumber: false, callerNumber: "+855123456789" });
    expect(a.verdict).toBe("scam");
  });
});

describe("classifyNumber", () => {
  it.each([
    ["1600123456", "bfsi-service"],
    ["+91 1600 123 456", "bfsi-service"],
    ["1401234567", "telemarketing"],
    ["+919876543210", "indian-mobile"],
    ["01123456789", "landline"],
    ["+447700900123", "international"],
    ["12", "unknown"],
  ])("classifies %s as %s", (input, expected) => {
    expect(classifyNumber(input).type).toBe(expected);
  });
});
