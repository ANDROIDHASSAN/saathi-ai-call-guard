import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

/** Family-only pages. The agent demo and "Check before you pay" stay public. */
const isFamilyPage = createRouteMatcher(["/dashboard(.*)", "/recordings(.*)"]);
const isCallLog = createRouteMatcher(["/api/calls"]);

const withClerk = clerkMiddleware(async (auth, req) => {
  // GET /api/calls is the family's call log. POST stays open to the phone agent, which signs with AGENT_SECRET.
  if (isFamilyPage(req) || (isCallLog(req) && req.method === "GET")) await auth.protect();
}, { signInUrl: "/sign-in", signUpUrl: "/sign-up" });

/** Without Clerk keys (zero-key demo mode) every page stays open. */
export default process.env.CLERK_SECRET_KEY ? withClerk : () => NextResponse.next();

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
