/** Zod schemas for every trust boundary: browser input, agent reports and dial requests. */
import { z } from "zod";

/** Input from the browser "Check before you pay" box. */
export const CheckRequest = z.object({
  text: z.string().trim().min(3, "Please enter a few words").max(4000),
});

/** Report sent by the phone agent after it screens a call. */
export const CallReport = z.object({
  callerNumber: z.string().trim().regex(/^\+?\d{6,15}$/),
  claimedIdentity: z.string().trim().max(120).default("Unknown"),
  transcript: z.string().trim().min(1).max(20000),
  fromFamilyNumber: z.boolean().default(false),
  source: z.enum(["phone", "web"]).default("phone"),
});

/**
 * "Call my phone" request. Indian mobiles only (+91, starts 6-9): it caps toll cost and keeps the
 * agent from dialling premium or foreign numbers. Output is always E.164, e.g. +919876543210.
 */
export const DialRequest = z.object({
  phone: z
    .string()
    .transform((v) => v.replace(/[\s()-]/g, "").replace(/^(\+91|0091|91(?=\d{10}$)|0(?=\d{10}$))/, ""))
    .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number"))
    .transform((v) => `+91${v}`),
  consent: z.literal(true, { errorMap: () => ({ message: "Please confirm this is your number" }) }),
});

export type CheckRequestT = z.infer<typeof CheckRequest>;
export type CallReportT = z.infer<typeof CallReport>;
