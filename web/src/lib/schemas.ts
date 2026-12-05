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

export type CheckRequestT = z.infer<typeof CheckRequest>;
export type CallReportT = z.infer<typeof CallReport>;
