import type { Metadata } from "next";
import { CallFeed } from "@/components/CallFeed";

export const metadata: Metadata = { title: "Calls · Saathi" };

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <h1 className="font-serif text-5xl tracking-tight sm:text-6xl">Calls for Kamla Devi</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        Every unknown call Saathi answered. Family numbers always ring through and are never screened.
      </p>
      <div className="mt-10">
        <CallFeed />
      </div>
    </div>
  );
}
