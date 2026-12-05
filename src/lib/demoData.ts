/**
 * Seeded scenarios so the app works with zero keys and zero phone setup.
 * All names, numbers and UPI IDs are fictional.
 */
import { analyzeTranscript } from "./stageTracker";
import type { ScreenedCall } from "./callStore";

export interface Scenario {
  readonly id: string;
  readonly title: string;
  readonly claimedIdentity: string;
  readonly fromFamilyNumber: boolean;
  readonly transcript: string;
}

export const SCENARIOS: readonly Scenario[] = [
  {
    id: "digital-arrest",
    title: "Fake CBI officer — 'digital arrest'",
    claimedIdentity: "CBI officer",
    fromFamilyNumber: false,
    transcript:
      "This is Inspector Sharma from CBI. A parcel with drugs was booked on your Aadhaar. There is an arrest warrant. Stay on video call and do not tell anyone, this is confidential. To clear your name transfer 95,000 rupees to the RBI verification account rbi.verify@okaxis.",
  },
  {
    id: "cloned-son",
    title: "Cloned voice — 'son' in an accident",
    claimedIdentity: "Son (unknown number)",
    fromFamilyNumber: false,
    transcript:
      "Papa it's me papa, your son. I had an accident and I am in hospital, the police are here. Please don't tell mummy. Send money now on UPI to help.rahul99@ybl, I will explain later.",
  },
  {
    id: "fake-amazon",
    title: "Fake Amazon 'refund' asking for OTP",
    claimedIdentity: "Amazon customer care",
    fromFamilyNumber: false,
    transcript:
      "Hello madam, calling from Amazon. Your refund of Rs 4,999 is pending. Please tell me the OTP you just received so I can credit it to your account.",
  },
  {
    id: "uber-genuine",
    title: "Genuine Uber driver",
    claimedIdentity: "Uber driver",
    fromFamilyNumber: false,
    transcript:
      "Hello, I am your Uber driver. I am waiting near the main gate of your society, white car. Should I come inside?",
  },
  {
    id: "courier-genuine",
    title: "Genuine courier delivery",
    claimedIdentity: "Courier delivery",
    fromFamilyNumber: false,
    transcript:
      "Hello, this is the courier delivery person. I am outside your building with a parcel for Kamla Devi. Nothing to pay, it is prepaid. I will leave it with the security guard.",
  },
];

export const DEMO_CALLS: ScreenedCall[] = SCENARIOS.map((s, i) => ({
  id: `demo-${s.id}`,
  receivedAt: new Date(Date.UTC(2026, 11, 5, 4, 30 + i * 7)).toISOString(),
  caller: `••••••${String(4021 + i * 1111).slice(-4)}`,
  claimedIdentity: s.claimedIdentity,
  summary: s.title,
  analysis: analyzeTranscript(s.transcript, { fromFamilyNumber: s.fromFamilyNumber }),
  source: "demo",
}));
