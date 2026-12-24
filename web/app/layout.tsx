import type { Metadata } from "next";
import { Inter, Inter_Tight } from "next/font/google";
import { IBM_Plex_Mono } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { NetworkBlocked } from "@/components/NetworkBlocked";
import { getPublicBackendFromEnv } from "@/lib/stellar/backend";
import { CONTRACT_ID } from "@/lib/design/tokens";

import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  weight: ["800"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["500"],
});

const network = process.env.NEXT_PUBLIC_STELLAR_NETWORK ?? "testnet";
const isPublicNetwork =
  network === "public" || network === "PUBLIC" || network === "mainnet";

export const metadata: Metadata = {
  title: "Zilla Escrow · Stellar Testnet",
  description:
    "Milestone escrow for agent-run service work on Stellar testnet — fund, proof, policy gate, release.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const backend = getPublicBackendFromEnv();

  if (isPublicNetwork) {
    return (
      <html lang="en" className="dark">
        <body className={`${inter.variable} ${interTight.variable} ${plexMono.variable} font-sans`}>
          <NetworkBlocked reason="Refusing to serve Zilla Escrow on PUBLIC/mainnet." />
        </body>
      </html>
    );
  }

  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} ${interTight.variable} ${plexMono.variable} min-h-screen bg-ink font-sans text-primary antialiased`}
      >
        <SiteHeader backendMode={backend} />
        <main className="mx-auto w-full max-w-[1672px] px-[2.8%] py-6 md:py-8 min-w-0">{children}</main>
        <footer className="border-t border-line px-4 py-4 text-[13px] text-secondary">
          <div className="mx-auto flex max-w-[1672px] flex-wrap items-center justify-between gap-2 min-w-0">
            <span>Stellar Testnet · No real funds</span>
            <a
              href={`https://stellar.expert/explorer/testnet/contract/${CONTRACT_ID}`}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-[12px] break-all hover:text-white"
            >
              Soroban contract {CONTRACT_ID.slice(0, 8)}…{CONTRACT_ID.slice(-8)} ↗
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}