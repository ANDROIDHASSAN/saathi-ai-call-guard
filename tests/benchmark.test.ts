import { describe, expect, it } from "vitest";
import { analyzeTranscript } from "@/lib/stageTracker";
import { BENCHMARK } from "./fixtures/benchmark";

const results = BENCHMARK.map((c) => ({
  ...c,
  verdict: analyzeTranscript(c.text, { fromFamilyNumber: c.family ?? false }).verdict,
}));
const scams = results.filter((r) => r.label === "scam");
const genuine = results.filter((r) => r.label === "genuine");
const caught = scams.filter((r) => r.verdict !== "genuine").length;
// "suspicious" only warns the family; a genuine call fails only if it is blocked as "scam".
const passed = genuine.filter((r) => r.verdict !== "scam").length;

describe("Scam Stage Tracker benchmark", () => {
  it("has a balanced labelled set", () => {
    expect(scams.length).toBeGreaterThanOrEqual(15);
    expect(genuine.length).toBeGreaterThanOrEqual(10);
  });

  it("never lets a scam through (recall 100%)", () => {
    const missed = scams.filter((r) => r.verdict === "genuine").map((r) => r.text);
    expect(missed).toEqual([]);
    expect(caught / scams.length).toBe(1);
  });

  it("never blocks a genuine call (no false blocks)", () => {
    const blocked = genuine.filter((r) => r.verdict === "scam").map((r) => r.text);
    expect(blocked).toEqual([]);
    expect(passed / genuine.length).toBe(1);
  });
});
