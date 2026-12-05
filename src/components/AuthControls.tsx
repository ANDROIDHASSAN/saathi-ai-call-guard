import Link from "next/link";
import { Suspense } from "react";
import { Show, UserButton } from "@clerk/nextjs";

/** Sign-in link or the account menu. Rendered only when Clerk keys are configured. */
export function AuthControls() {
  return (
    <Suspense fallback={<span className="size-9" aria-hidden="true" />}>
      <Show when="signed-out">
        <Link href="/sign-in" className="rounded-full px-4 py-2.5 text-[15px] text-muted hover:bg-paper hover:text-ink">
          Sign in
        </Link>
      </Show>
      <Show when="signed-in">
        <UserButton appearance={{ elements: { avatarBox: "size-9" } }} />
      </Show>
    </Suspense>
  );
}
