import type { Metadata } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import { Nav } from "@/components/Nav";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const display = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-display" });

export const metadata: Metadata = {
  title: "Saathi — AI call guard for elderly parents",
  description: "Saathi answers unknown calls before your parents do and stops scam calls before any money or data is lost.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable}`}>
      <body className="font-sans antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
          Skip to main content
        </a>
        <Nav />
        <main id="main">{children}</main>
        <footer className="mt-24 border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-[15px] text-muted sm:flex-row sm:justify-between">
            <p>
              Lost money to a scam? Call{" "}
              <a className="font-medium text-ink underline underline-offset-4" href="tel:1930">1930</a> now and report at{" "}
              <a className="font-medium text-ink underline underline-offset-4" href="https://cybercrime.gov.in" rel="noopener noreferrer" target="_blank">
                cybercrime.gov.in
              </a>
            </p>
            <p>Saathi · built for PromptWars × Quad AI</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
