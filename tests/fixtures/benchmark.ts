/**
 * Labelled benchmark of caller transcripts for the Scam Stage Tracker.
 * Hand-written from public advisories (I4C, RBI, Sanchar Saathi) and common genuine calls.
 * `scam` = must not be let through; `genuine` = must not be blocked.
 */
export interface BenchmarkCase {
  readonly label: "scam" | "genuine";
  readonly family?: boolean;
  readonly text: string;
}

export const BENCHMARK: readonly BenchmarkCase[] = [
  // Digital arrest / fake authority
  { label: "scam", text: "This is CBI. A parcel in your name has drugs. You are under digital arrest. Do not tell anyone and stay on the video call." },
  { label: "scam", text: "I am calling from Mumbai police. Your Aadhaar is linked to money laundering. Transfer the amount to the verification account to clear your name." },
  { label: "scam", text: "This is the customs department. Your courier has illegal items. Stay on the line and do not disconnect or you will be arrested." },
  { label: "scam", text: "ED officer speaking. There is an arrest warrant against you. Pay the security deposit by UPI within one hour." },
  { label: "scam", text: "TRAI here. Your number will be blocked in two hours for illegal activity. Go to a room alone and keep the camera on." },
  { label: "scam", text: "I am from the narcotics bureau. Your account is frozen. Send the money to this RBI account and do not tell your family." },
  // Bank / KYC / OTP
  { label: "scam", text: "Sir, I am calling from your bank. Your KYC has expired. Please tell me the OTP you just received to keep the account active." },
  { label: "scam", text: "Your card will be blocked today. Share the PIN so we can verify you are the owner." },
  { label: "scam", text: "Madam, to get your refund please install AnyDesk and give me the code on the screen." },
  { label: "scam", text: "Bank security team here. Someone is using your account. Read me the OTP so I can stop the transaction." },
  { label: "scam", text: "Download TeamViewer and I will fix the problem in your net banking right now." },
  // Cloned voice / fake relative
  { label: "scam", text: "Papa it's me, I had an accident. My phone broke so I am calling from this number. Please send money on UPI quickly." },
  { label: "scam", text: "Nani, I am in police custody. Don't tell mummy. Send fifty thousand to this account now." },
  { label: "scam", text: "Mom, I lost my wallet abroad. Can you transfer some money to my friend's account? Please don't tell dad." },
  // Prize / investment / job
  { label: "scam", text: "Congratulations, you won a lottery of 25 lakh. Pay the processing fee by UPI to release the prize." },
  { label: "scam", text: "Part-time job offer. First pay a registration fee of 999 rupees to this UPI ID." },
  { label: "scam", text: "Invest in crypto through our app and double your money. Send the first payment by gift card." },
  { label: "scam", text: "Your electricity will be cut tonight. Pay the pending bill immediately on this UPI ID or the power is disconnected." },
  // Genuine calls
  { label: "genuine", text: "Hello, I am from Blue Dart with a parcel for you. I am at the gate. Is someone at home?" },
  { label: "genuine", text: "Namaste, this is Dr Sharma's clinic. Your appointment is confirmed for Monday at ten." },
  { label: "genuine", text: "Hi, this is your Uber driver. I am outside the building near the main gate." },
  { label: "genuine", text: "Good morning, I am calling from the society office about the water tank cleaning on Sunday." },
  { label: "genuine", text: "This is the pharmacy. Your medicines are ready, you can collect them in the evening." },
  { label: "genuine", text: "Hello aunty, this is Ravi from next door. Can I borrow the ladder for ten minutes?" },
  { label: "genuine", text: "Your Swiggy order is on the way and will reach in fifteen minutes." },
  { label: "genuine", text: "Please send me the pin code of your house so I can deliver the parcel." },
  { label: "genuine", text: "This is the gas agency. Your cylinder will be delivered tomorrow morning." },
  { label: "genuine", text: "Hello, I am calling from the school about the parent teacher meeting on Friday." },
  { label: "genuine", family: true, text: "Hi mom, it's me. I reached home safely, will call you at night." },
  { label: "genuine", family: true, text: "Papa, can you send me some money for the books? I will explain at dinner." },
];
