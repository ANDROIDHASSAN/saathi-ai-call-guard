import type { NextConfig } from "next";

/** Clerk's Frontend API host is base64-encoded in the publishable key: pk_test_<base64("host$")>. */
function clerkHost(): string {
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
  const encoded = key.split("_")[2];
  return encoded ? `https://${Buffer.from(encoded, "base64").toString("utf8").replace(/\$$/, "")}` : "";
}

const clerk = clerkHost();
/** Bot protection Clerk runs during sign-in and OAuth callbacks (Cloudflare Turnstile + Clerk Protect). */
const turnstile = clerk ? "https://challenges.cloudflare.com https://*.protect.clerk.com" : "";
/** The browser talks to LiveKit directly for the live agent call (signalling over wss, region lookup over https). */
const livekit = process.env.LIVEKIT_URL ? `${process.env.LIVEKIT_URL} ${process.env.LIVEKIT_URL.replace(/^wss?/, "https")}` : "";
const livekitCloud = process.env.LIVEKIT_URL?.includes(".livekit.cloud") ? "wss://*.livekit.cloud https://*.livekit.cloud" : "";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${clerk} ${turnstile}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: ${clerk ? "https://img.clerk.com" : ""}`,
  "media-src 'self' blob:",
  `connect-src 'self' ${clerk} ${turnstile} ${livekit} ${livekitCloud}`,
  `frame-src ${turnstile || "'none'"}`,
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].map((d) => d.replace(/\s+/g, " ").trim()).join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
