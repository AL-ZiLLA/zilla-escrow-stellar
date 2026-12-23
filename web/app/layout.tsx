import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Header } from "@/components/Header";
import { NetworkBlocked } from "@/components/NetworkBlocked";
import { getPublicBackendFromEnv } from "@/lib/stellar/backend";

import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

const network = process.env.NEXT_PUBLIC_STELLAR_NETWORK ?? "testnet";
const isPublicNetwork =
  network === "public" || network === "PUBLIC" || network === "mainnet";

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
  const backend = getPublicBackendFromEnv();

  if (isPublicNetwork) {
    return (
      <html lang="en" className="dark">
        <body className={`${inter.variable} ${jetbrains.variable} font-sans`}>
          <NetworkBlocked reason="Refusing to serve Zilla Escrow on PUBLIC/mainnet." />
        </body>
      </html>
    );
  }

  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} ${jetbrains.variable} min-h-screen bg-bg font-sans text-primary antialiased`}
      >
        <Header backendMode={backend} />
        <main className="mx-auto max-w-[1440px] px-4 py-8 md:px-6">{children}</main>
        <footer className="border-t border-border py-6 text-center text-[12px] text-muted">
          Stellar testnet only. Demo data is fictional. No real funds.
          {backend === "claimable" && " · Fallback: Claimable Balances"}
        </footer>
      </body>
    </html>
  );
}