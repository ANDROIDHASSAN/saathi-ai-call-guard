/**
 * Scam script knowledge base. A genuine authority follows a slow, written, in-person
 * process; a scam compresses it into one call: Authority → Fear → Isolation → Payment.
 * Keywords are lowercase and matched on word boundaries against a normalised transcript.
 */

export type Stage = "authority" | "fear" | "isolation" | "payment";

export const STAGE_ORDER: readonly Stage[] = ["authority", "fear", "isolation", "payment"];

export interface StageRule {
  readonly stage: Stage;
  readonly keywords: readonly string[];
  /** One plain-English sentence shown to the family when this stage is detected. */
  readonly explanation: string;
}

export const STAGE_RULES: readonly StageRule[] = [
  {
    stage: "authority",
    keywords: [
      "police", "cbi", "ed officer", "enforcement directorate", "rbi", "reserve bank",
      "trai", "customs", "narcotics", "cyber cell", "income tax", "bank manager",
      "bank officer", "fedex", "courier", "dhl", "telecom department", "your son",
      "your grandson", "your daughter", "it's me papa", "it is me papa", "mummy it's me",
    ],
    explanation: "The caller claimed to be an official or a family member from an unknown number.",
  },
  {
    stage: "fear",
    keywords: [
      "arrest", "arrested", "warrant", "money laundering", "drugs", "illegal parcel",
      "account will be blocked", "account blocked", "sim will be blocked", "case registered",
      "fir", "accident", "hospital", "jail", "legal action", "suspended", "kyc expired",
    ],
    explanation: "The caller used threats or an emergency to create panic.",
  },
  {
    stage: "isolation",
    keywords: [
      "don't tell anyone", "do not tell anyone", "don't tell", "keep this secret",
      "confidential", "stay on the call", "do not disconnect", "don't disconnect",
      "stay on video", "switch on your camera", "go to a room", "alone in a room",
      "digital arrest", "don't call your family", "do not inform",
    ],
    explanation: "The caller demanded secrecy or tried to keep the person on the line — the core of a 'digital arrest'.",
  },
  {
    stage: "payment",
    keywords: [
      "transfer", "send money", "money", "pay now", "upi", "verification account", "safe account",
      "security deposit", "refundable", "gift card", "crypto", "bitcoin", "fine amount",
      "processing fee", "settlement amount",
    ],
    explanation: "The caller asked for money to be moved.",
  },
];

/** Asks that are never legitimate on an unsolicited call — an instant SCAM verdict. */
export const CRITICAL_ASKS: readonly { keyword: string; explanation: string }[] = [
  { keyword: "otp", explanation: "No real bank, police or company ever asks for an OTP on a call." },
  { keyword: "one time password", explanation: "No real bank, police or company ever asks for an OTP on a call." },
  { keyword: "upi pin", explanation: "Nobody genuine ever asks for a UPI or ATM PIN." },
  { keyword: "atm pin", explanation: "Nobody genuine ever asks for a UPI or ATM PIN." },
  { keyword: "your pin", explanation: "Nobody genuine ever asks for a UPI or ATM PIN." },
  { keyword: "the pin", explanation: "Nobody genuine ever asks for a UPI or ATM PIN." },
  { keyword: "pin number", explanation: "Nobody genuine ever asks for a UPI or ATM PIN." },
  { keyword: "card pin", explanation: "Nobody genuine ever asks for a UPI or ATM PIN." },
  { keyword: "cvv", explanation: "Nobody genuine ever asks for a card CVV." },
  { keyword: "password", explanation: "No bank, police or company ever asks for a password on a call." },
  { keyword: "net banking", explanation: "No bank ever asks for net-banking details on a call." },
  { keyword: "card number", explanation: "Nobody genuine asks for a full card number on an unsolicited call." },
  { keyword: "anydesk", explanation: "Remote-access apps let the caller control the phone and empty the account." },
  { keyword: "teamviewer", explanation: "Remote-access apps let the caller control the phone and empty the account." },
  { keyword: "quicksupport", explanation: "Remote-access apps let the caller control the phone and empty the account." },
  { keyword: "screen share", explanation: "Sharing the screen exposes OTPs and banking apps to the caller." },
];

export const SAFETY_FACTS: readonly string[] = [
  "There is no such thing as a 'digital arrest' in Indian law. Police, CBI, ED, RBI and TRAI never question or arrest anyone on a video call.",
  "No official ever asks you to transfer money to 'verify' or 'clear' a case.",
  "Never share an OTP, PIN or your screen, and never install AnyDesk or TeamViewer for a caller.",
  "If money was sent, call 1930 immediately and report at cybercrime.gov.in.",
  "Report fraud calls and messages on sancharsaathi.gov.in (Chakshu).",
];
