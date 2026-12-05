import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";
import { Orb } from "@/components/Orb";

export const metadata: Metadata = { title: "Sign in · Saathi" };

export default function SignInPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-5 pt-14">
      <Orb palette="ember" size={88} />
      <h1 className="mt-6 text-center font-serif text-5xl tracking-tight">Family sign in</h1>
      <p className="mt-3 text-center text-lg text-muted">See the calls Saathi answered and listen to recordings.</p>
      <div className="mt-8">
        <SignIn />
      </div>
    </div>
  );
}
