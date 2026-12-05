import { describe, expect, it } from "vitest";
import { extractIndicators, extractPhones, extractUpiIds, mask } from "@/lib/extractors";

describe("extractors", () => {
  it("extracts UPI IDs and lowercases them", () => {
    expect(extractUpiIds("pay to Help.Rahul99@YBL now")).toEqual(["help.rahul99@ybl"]);
  });

  it("does not mistake an email for a UPI ID", () => {
    expect(extractUpiIds("write to support@bank.com")).toEqual([]);
  });

  it("extracts Indian mobile numbers in common formats", () => {
    expect(extractPhones("call +91 98765 43210 or 9123456789")).toEqual(["9876543210", "9123456789"]);
  });

  it("extracts IFSC, account number and amount", () => {
    const found = extractIndicators("Account number 1234 5678 9012, IFSC SBIN0001234, pay Rs 95,000");
    expect(found).toContainEqual({ kind: "ifsc", value: "SBIN0001234" });
    expect(found).toContainEqual({ kind: "account", value: "123456789012" });
    expect(found).toContainEqual({ kind: "amount", value: "95000" });
  });

  it("extracts links", () => {
    expect(extractIndicators("open https://kyc-update.example/verify")).toContainEqual({
      kind: "url",
      value: "https://kyc-update.example/verify",
    });
  });

  it("deduplicates repeated indicators", () => {
    const found = extractIndicators("raj@okaxis and again raj@okaxis");
    expect(found.filter((i) => i.kind === "upi")).toHaveLength(1);
  });

  it("masks all but the last four characters", () => {
    expect(mask("9876543210")).toBe("••••••3210");
    expect(mask("123")).toBe("****");
  });
});
