"use client";

import { useState, type FormEvent } from "react";

type Status = { readonly kind: "idle" | "sending" | "ok" | "error"; readonly text: string };

/** "Call my phone": the real Saathi agent rings the visitor's own mobile. No sign-in. */
export function CallMe() {
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle", text: "" });

  async function submit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setStatus({ kind: "sending", text: "Placing the call…" });
    const res = await fetch("/api/dial", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ phone, consent }),
    }).catch(() => null);
    const body = (await res?.json().catch(() => ({}))) as { to?: string; error?: string } | undefined;
    if (!res?.ok) {
      setStatus({ kind: "error", text: body?.error ?? "Could not place the call. Please try again." });
      return;
    }
    setStatus({ kind: "ok", text: `Saathi is calling ${body?.to ?? "you"} now. Pick up and pretend to be the caller: try to scam it.` });
  }

  return (
    <form onSubmit={(e) => void submit(e)} aria-labelledby="callme-title" className="mx-auto mt-8 max-w-xl rounded-3xl border border-line bg-white p-6 sm:p-8">
      <h3 id="callme-title" className="text-2xl font-medium tracking-tight">Or get a call on your phone</h3>
      <p className="mt-2 text-[17px] text-muted">
        Enter your Indian mobile number. Saathi rings you within seconds, says it is an AI assistant and screens you like
        any unknown caller. Up to 4 minutes, no sign-in.
      </p>
      <label htmlFor="callme-phone" className="mt-5 block text-[17px] font-medium">Mobile number</label>
      <div className="mt-2 flex flex-wrap gap-3">
        <input
          id="callme-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          maxLength={16}
          placeholder="98765 43210"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          aria-describedby="callme-status"
          className="min-w-0 flex-1 rounded-full border border-line px-5 py-3 text-lg focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ink"
        />
        <button
          type="submit"
          disabled={status.kind === "sending" || !consent}
          className="rounded-full bg-[#1c1d33] px-7 py-3 text-lg font-medium text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
        >
          Call me
        </button>
      </div>
      <label className="mt-4 flex items-start gap-3 text-[16px]">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-5 shrink-0" />
        This is my own number and I agree to receive one call from the Saathi AI agent.
      </label>
      <p
        id="callme-status"
        role="status"
        aria-live="polite"
        className={`mt-4 min-h-6 text-[17px] ${status.kind === "error" ? "text-red-700" : status.kind === "ok" ? "text-green-800" : "text-muted"}`}
      >
        {status.text}
      </p>
    </form>
  );
}
