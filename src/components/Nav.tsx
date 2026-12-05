"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const LINKS: readonly { href: string; label: string }[] = [
  { href: "/agent", label: "Agent" },
  { href: "/dashboard", label: "Calls" },
  { href: "/recordings", label: "Recordings" },
  { href: "/check", label: "Check before you pay" },
];

export function Nav({ auth }: { readonly auth: ReactNode }) {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b border-line/70 bg-white/80 backdrop-blur-md">
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <Link href="/" className="font-serif text-3xl leading-none tracking-tight">saathi</Link>
        <ul className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={path === l.href ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-[15px] transition-colors hover:bg-paper ${
                  path === l.href ? "bg-paper font-medium text-ink" : "text-muted"
                }`}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          {auth}
          <Link href="/agent" className="rounded-full bg-ink px-5 py-2.5 text-[15px] font-medium text-white hover:bg-stone-800">
            Try the agent
          </Link>
        </div>
      </nav>
      <ul className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={path === l.href ? "page" : undefined}
              className={`block whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${path === l.href ? "bg-paper font-medium" : "text-muted"}`}
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </header>
  );
}
