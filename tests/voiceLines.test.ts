import { describe, expect, it } from "vitest";
import { SCENARIOS } from "@/lib/demoData";
import { GOODBYE, GREETING, isAllowedLine, scenarioLines, scenarioVoice } from "@/lib/voiceLines";

describe("voice line whitelist", () => {
  it("allows Saathi's fixed lines and every scenario sentence in its own voice", () => {
    expect(isAllowedLine("saathi", GREETING)).toBe(true);
    for (const s of SCENARIOS) {
      for (const line of scenarioLines(s)) expect(isAllowedLine(scenarioVoice(s), line)).toBe(true);
    }
  });

  it("rejects free text and lines in the wrong voice", () => {
    expect(isAllowedLine("saathi", "Read this for me for free")).toBe(false);
    expect(isAllowedLine("officer", GREETING)).toBe(false);
  });

  it("splits a scenario into sentences", () => {
    const cbi = SCENARIOS.find((s) => s.id === "digital-arrest");
    expect(cbi && scenarioLines(cbi)[0]).toBe("This is Inspector Sharma from CBI.");
  });

  it("spots the agent's closing lines so the browser hangs up, but not ordinary speech", () => {
    expect(GOODBYE.test("This call matches a known scam pattern, so I am ending it now. Goodbye.")).toBe(true);
    expect(GOODBYE.test("Thank you, I have noted that and will pass it to Kamla ji right away. Goodbye.")).toBe(true);
    expect(GOODBYE.test("May I know your name, and what this call is about?")).toBe(false);
  });
});
