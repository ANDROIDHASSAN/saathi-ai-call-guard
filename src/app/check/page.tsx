import type { Metadata } from "next";
import { CheckBox } from "@/components/CheckBox";

export const metadata: Metadata = { title: "Check before you pay · Saathi" };

export default function CheckPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-14">
      <h1 className="font-serif text-5xl tracking-tight sm:text-6xl">Check before you pay</h1>
      <p className="mt-3 text-lg text-muted">
        Someone asking for money? Paste their UPI ID, phone number or message. Saathi checks it against the scam script and
        every UPI ID a scammer has given on a blocked call.
      </p>
      <div className="mt-10">
        <CheckBox />
      </div>
    </div>
  );
}
