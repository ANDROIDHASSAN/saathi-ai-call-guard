import type { Metadata } from "next";
import { SignUp } from "@clerk/nextjs";
import { Orb } from "@/components/Orb";

export const metadata: Metadata = { title: "Create account · Saathi" };

export default function SignUpPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-5 pt-14">
      <Orb palette="iris" size={88} />
      <h1 className="mt-6 text-center font-serif text-5xl tracking-tight">Protect a parent</h1>
      <p className="mt-3 text-center text-lg text-muted">One account for the family. Set it up once, Saathi does the rest.</p>
      <div className="mt-8">
        <SignUp />
      </div>
    </div>
  );
}
