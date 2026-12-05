import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Saathi — AI call guard for elderly parents",
  description: "Saathi answers unknown calls before your parents do and stops scam calls before any money or data is lost.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-slate-100 text-slate-900 antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-white focus:p-3 focus:text-lg">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
