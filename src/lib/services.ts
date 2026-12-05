/**
 * How genuine everyday callers behave in India, so Saathi lets them through and catches impostors.
 * Delivery and ride apps call through masked numbers, so the NUMBER cannot prove who they are —
 * what they ASK for can. A genuine delivery or ride call only needs location, arrival or a
 * hand-over; it never needs money, a link, an app install or an OTP read out on the phone.
 */

export type ServiceCategory = "ride" | "food" | "delivery" | "bank" | "telecom" | "utility";

export interface ServiceConvention {
  readonly name: string;
  readonly category: ServiceCategory;
  readonly aliases: readonly string[];
  /** Plain-English note shown when an impostor uses this brand. */
  readonly neverOnACall: string;
}

const DELIVERY_RULE =
  "Delivery partners only need your address or to hand over the parcel. Share a delivery OTP only face to face at your door, never on a phone call, and never pay a 're-delivery' or 'customs' fee by link or UPI.";
const RIDE_RULE =
  "Ride drivers only call about the pickup point. Tell the ride PIN only to the driver in person when you get in, never on a call, and never pay before the ride.";
const BANK_RULE =
  "Banks never ask for an OTP, PIN, CVV or remote-access app on a call, and never ask you to move money to a 'safe' account. Bank service calls come from 1600-series numbers.";

export const SERVICES: readonly ServiceConvention[] = [
  { name: "Uber", category: "ride", aliases: ["uber"], neverOnACall: RIDE_RULE },
  { name: "Ola", category: "ride", aliases: ["ola cab", "ola driver", "ola"], neverOnACall: RIDE_RULE },
  { name: "Rapido", category: "ride", aliases: ["rapido"], neverOnACall: RIDE_RULE },
  { name: "Swiggy", category: "food", aliases: ["swiggy", "instamart"], neverOnACall: DELIVERY_RULE },
  { name: "Zomato", category: "food", aliases: ["zomato", "blinkit"], neverOnACall: DELIVERY_RULE },
  { name: "Zepto", category: "delivery", aliases: ["zepto"], neverOnACall: DELIVERY_RULE },
  { name: "Amazon", category: "delivery", aliases: ["amazon"], neverOnACall: DELIVERY_RULE },
  { name: "Flipkart", category: "delivery", aliases: ["flipkart", "ekart"], neverOnACall: DELIVERY_RULE },
  { name: "India Post / couriers", category: "delivery", aliases: ["india post", "speed post", "delhivery", "blue dart", "dtdc", "fedex", "dhl", "courier"], neverOnACall: DELIVERY_RULE },
  { name: "Banks", category: "bank", aliases: ["sbi", "hdfc", "icici", "axis bank", "kotak", "bank of baroda", "pnb", "canara", "bank"], neverOnACall: BANK_RULE },
  { name: "Telecom", category: "telecom", aliases: ["jio", "airtel", "vodafone", "vi customer care", "bsnl"], neverOnACall: "Telecom companies never threaten to block your SIM within hours and never ask for an OTP, Aadhaar photo or payment on a call." },
  { name: "Electricity", category: "utility", aliases: ["electricity", "bescom", "power cut", "electricity board"], neverOnACall: "Electricity boards never threaten a disconnection 'tonight' on a phone call and never ask you to pay a personal number or install an app." },
];

export function findService(normalisedText: string, contains: (t: string, p: string) => boolean): ServiceConvention | null {
  return SERVICES.find((s) => s.aliases.some((a) => contains(normalisedText, a))) ?? null;
}

export type NumberType = "bfsi-service" | "telemarketing" | "international" | "indian-mobile" | "landline" | "unknown";

export interface NumberInfo {
  readonly type: NumberType;
  readonly note: string;
}

/**
 * Classifies the caller ID. 1600-series = regulated BFSI/government service calls; 140-series =
 * registered telemarketing; a foreign code claiming to be an Indian official is a classic scam.
 * Caller IDs can be spoofed, so this only adds or removes suspicion — it never clears a call alone.
 * Limit: STD codes starting 6–9 (e.g. 080) are indistinguishable from mobiles without trunk context.
 */
export function classifyNumber(raw: string): NumberInfo {
  const n = raw.replace(/[^\d+]/g, "");
  const local = n.replace(/^\+91/, "").replace(/^0(?=\d{10}$)/, "");
  if (n.startsWith("+") && !n.startsWith("+91")) {
    return { type: "international", note: "International number. Indian police, banks and couriers do not call from abroad." };
  }
  if (/^1600\d{6}$/.test(local)) return { type: "bfsi-service", note: "1600-series: used by regulated banks, insurers and government for service calls." };
  if (/^140\d{7}$/.test(local)) return { type: "telemarketing", note: "140-series: registered promotional telemarketing." };
  if (/^[6-9]\d{9}$/.test(local)) return { type: "indian-mobile", note: "Ordinary mobile number. Banks and officials do not make service calls from personal mobiles." };
  if (/^[1-5]\d{9}$/.test(local)) return { type: "landline", note: "Landline or masked business number (delivery and ride apps often use these)." };
  return { type: "unknown", note: "Unrecognised number format." };
}
