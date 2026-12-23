import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Header } from "@/components/Header";
import { getBackendFromEnv } from "@/lib/stellar/backend";
import { assertTestnetOnly } from "@/lib/stellar/network";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Zilla Escrow · Stellar (testnet)",
  description:
    "Milestone escrow for agent-run service work on Stellar testnet — fund, proof, policy gate, release.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  try {
    assertTestnetOnly();
  } catch {
    // Build-time guard surfaces in /api/health; refuse PUBLIC at runtime in routes.
  }

  const backend = getBackendFromEnv();

  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${jetbrains.variable} min-h-screen bg-bg font-sans text-primary antialiased`}>
        <Header />
        <main className="mx-auto max-w-[1440px] px-4 py-8 md:px-6">{children}</main>
        <footer className="border-t border-border py-6 text-center text-[12px] text-muted">
          Stellar testnet only. Demo data is fictional. No real funds.
          {backend === "claimable" && " · Fallback: Claimable Balances"}
        </footer>
      </body>
    </html>
  );
}