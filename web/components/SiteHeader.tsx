"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ZillaLogo } from "@/components/design/ZillaLogo";
import { HowItWorksDialog } from "@/components/design/HowItWorksDialog";
import { STELLAR_REPO } from "@/lib/design/tokens";
import { BackendBadge } from "@/components/BackendBadge";
import { NetworkBadge } from "@/components/NetworkBadge";

export function SiteHeader({ backendMode }: { backendMode: "soroban" | "claimable" }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isWorkspace = pathname.startsWith("/demo") || pathname.startsWith("/escrow");
  const [howOpen, setHowOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-ink/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-[84px] max-w-[1672px] items-center gap-4 px-[4%] max-md:min-h-16 max-md:px-4">
          <ZillaLogo href="/" />
          <nav className="mx-auto hidden items-center gap-8 text-[15px] font-medium text-secondary md:flex" aria-label="Primary">
            {isHome ? (
              <>
                <button
                  type="button"
                  className="min-h-11 transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-vermilion"
                  onClick={() => setHowOpen(true)}
                >
                  How it works
                </button>
                <Link href="/verify" className="min-h-11 leading-[44px] hover:text-white">
                  Verify
                </Link>
                <a href={STELLAR_REPO} target="_blank" rel="noreferrer" className="min-h-11 leading-[44px] hover:text-white">
                  GitHub ↗
                </a>
              </>
            ) : (
              <>
                <Link
                  href="/demo"
                  className={`min-h-11 leading-[44px] ${isWorkspace ? "border-b-2 border-vermilion text-white" : "hover:text-white"}`}
                >
                  Workspace
                </Link>
                <Link href="/verify" className="min-h-11 leading-[44px] hover:text-white">
                  Verify
                </Link>
                <a href={STELLAR_REPO} target="_blank" rel="noreferrer" className="min-h-11 leading-[44px] hover:text-white">
                  GitHub ↗
                </a>
              </>
            )}
          </nav>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2 min-w-0">
            <NetworkBadge />
            <BackendBadge mode={backendMode} />
            {isHome ? (
              <Link
                href="/demo"
                className="hidden min-h-11 items-center rounded-lg border border-line px-4 py-2 text-[14px] font-semibold text-white sm:inline-flex hover:bg-graphite"
              >
                Open workspace ↗
              </Link>
            ) : (
              <CopyLinkButton />
            )}
          </div>
        </div>
        {isHome && (
          <nav className="flex flex-wrap gap-3 border-t border-line/60 px-4 py-2 text-[13px] text-secondary md:hidden" aria-label="Primary mobile">
            <button type="button" onClick={() => setHowOpen(true)}>
              How it works
            </button>
            <Link href="/verify">Verify</Link>
            <a href={STELLAR_REPO} target="_blank" rel="noreferrer">
              GitHub ↗
            </a>
            <Link href="/demo">Open workspace ↗</Link>
          </nav>
        )}
      </header>
      <HowItWorksDialog open={howOpen} onClose={() => setHowOpen(false)} />
    </>
  );
}

function CopyLinkButton() {
  const pathname = usePathname();
  const match = pathname.match(/^\/escrow\/(\d+)/);
  if (!match) return null;
  const id = match[1];
  return (
    <button
      type="button"
      className="min-h-11 rounded-lg border border-line px-3 py-2 text-[13px] font-semibold text-white hover:bg-graphite"
      onClick={() => {
        const url = `${window.location.origin}/escrow/${id}`;
        void navigator.clipboard.writeText(url);
      }}
    >
      Copy link
    </button>
  );
}