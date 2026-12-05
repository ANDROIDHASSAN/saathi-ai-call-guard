import { describe, expect, it } from "vitest";
import { analyzeTranscript, containsPhrase, normalise } from "@/lib/stageTracker";
import { SCENARIOS } from "@/lib/demoData";

const stranger = { fromFamilyNumber: false };
const family = { fromFamilyNumber: true };

describe("analyzeTranscript", () => {
  it("flags the digital-arrest script as scam and reaches every stage", () => {
    const s = SCENARIOS.find((x) => x.id === "digital-arrest");
    const a = analyzeTranscript(s?.transcript ?? "", stranger);
    expect(a.verdict).toBe("scam");
    expect(a.stagesReached).toEqual(["authority", "fear", "isolation", "payment"]);
    expect(a.highestStage).toBe("payment");
  });

  it("flags a cloned-voice 'son' from an unknown number as scam", () => {
    const s = SCENARIOS.find((x) => x.id === "cloned-son");
    expect(analyzeTranscript(s?.transcript ?? "", stranger).verdict).toBe("scam");
  });

  it("lets a genuine courier through", () => {
    const s = SCENARIOS.find((x) => x.id === "courier-genuine");
    const a = analyzeTranscript(s?.transcript ?? "", stranger);
    expect(a.verdict).toBe("genuine");
    expect(a.highestStage).toBe("authority");
  });

  it("blocks on any OTP request even without other stages", () => {
    expect(analyzeTranscript("Please read me the OTP you just received", stranger).verdict).toBe("scam");
  });

  it("blocks a 'relative' from an unknown number asking for money", () => {
    expect(analyzeTranscript("Papa it's me papa, I am stuck, can you give me some money?", stranger).verdict).toBe("scam");
  });

  it("blocks the cloned-son pretext: new number plus a money ask", () => {
    const text = "I want some money from my mom. My phone is switched off, that's why I'm calling from this number.";
    expect(analyzeTranscript(text, stranger).verdict).toBe("scam");
  });

  it("does not flag a saved family number that mentions mom", () => {
    expect(analyzeTranscript("Tell my mom I will reach by 8", family).verdict).toBe("genuine");
  });

  it("blocks a request for a password", () => {
    expect(analyzeTranscript("I need your password to verify the account", stranger).verdict).toBe("scam");
  });

  it("blocks remote-access app requests", () => {
    expect(analyzeTranscript("Install AnyDesk so I can help you", stranger).verdict).toBe("scam");
  });

  it("treats isolation alone as scam", () => {
    expect(analyzeTranscript("Do not disconnect and don't tell anyone", stranger).verdict).toBe("scam");
  });

  it("marks authority plus fear without payment as suspicious", () => {
    expect(analyzeTranscript("This is the police, there is a case registered", stranger).verdict).toBe("suspicious");
  });

  it("does not raise the family-claim flag for a saved family number", () => {
    const a = analyzeTranscript("Papa it's me papa, coming home for dinner", family);
    expect(a.verdict).toBe("genuine");
  });

  it("marks a family claim from an unknown number as suspicious even without threats", () => {
    expect(analyzeTranscript("Hi it's me papa, new number", stranger).verdict).toBe("suspicious");
  });

  it("returns genuine for an ordinary call", () => {
    const a = analyzeTranscript("Hello aunty, the doctor's appointment is moved to Tuesday", stranger);
    expect(a.verdict).toBe("genuine");
    expect(a.reasons).toEqual([]);
  });

  it("captures the scammer's UPI ID", () => {
    const a = analyzeTranscript("Send it to rbi.verify@okaxis immediately", stranger);
    expect(a.indicators).toContainEqual({ kind: "upi", value: "rbi.verify@okaxis" });
  });
});

describe("phrase matching", () => {
  it("matches whole words only", () => {
    expect(containsPhrase(normalise("first information"), "fir")).toBe(false);
    expect(containsPhrase(normalise("an FIR is filed"), "fir")).toBe(true);
  });

  it("does not treat a postal PIN code as a PIN request", () => {
    expect(analyzeTranscript("What is your area pin code for delivery?", stranger).verdict).toBe("genuine");
    expect(analyzeTranscript("What is your pin code? I have a parcel.", stranger).verdict).toBe("genuine");
    expect(analyzeTranscript("Share the PIN so we can verify the card.", stranger).verdict).toBe("scam");
    expect(analyzeTranscript("Tell me your ATM pin code to unblock the account.", stranger).verdict).toBe("scam");
    expect(analyzeTranscript("Read out your UPI pin code now.", stranger).verdict).toBe("scam");
    expect(analyzeTranscript("What is your debit card pin code?", stranger).verdict).toBe("scam");
  });

  it("normalises curly apostrophes and case", () => {
    expect(normalise("DON’T Tell Anyone!")).toBe("don't tell anyone");
  });
});
