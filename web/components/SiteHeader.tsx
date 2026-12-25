"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ZillaLogo } from "@/components/design/ZillaLogo";
import { HowItWorksDialog } from "@/components/design/HowItWorksDialog";
import { STELLAR_REPO } from "@/lib/design/tokens";
import { NetworkBadge } from "@/components/NetworkBadge";

function GithubNavLink() {
  return (
    <a
      href={STELLAR_REPO}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap leading-[44px] hover:text-white"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="opacity-80">
        <path
          fill="currentColor"
          d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
        />
      </svg>
      GitHub ↗
    </a>
  );
}

export function SiteHeader({ backendMode }: { backendMode: "soroban" | "claimable" }) {
  void backendMode;
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isWorkspace = pathname.startsWith("/demo") || pathname.startsWith("/escrow");
  const [howOpen, setHowOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-ink/95 backdrop-blur-md">
        <div className="mx-auto flex h-[84px] max-w-[1672px] items-center gap-3 px-[4%] max-md:h-16 max-md:px-3">
          <div className="shrink-0">
            <ZillaLogo href="/" />
          </div>
          <nav
            className="mx-auto hidden items-center gap-7 text-[15px] font-medium text-secondary md:flex"
            aria-label="Primary"
          >
            {isHome ? (
              <>
                <button
                  type="button"
                  className="min-h-11 whitespace-nowrap transition hover:text-white"
                  onClick={() => setHowOpen(true)}
                >
                  How it works
                </button>
                <Link href="/verify" className="min-h-11 whitespace-nowrap leading-[44px] hover:text-white">
                  Verify
                </Link>
                <GithubNavLink />
              </>
            ) : (
              <>
                <Link
                  href="/demo"
                  className={`min-h-11 whitespace-nowrap leading-[44px] ${isWorkspace ? "border-b-2 border-vermilion text-white" : "hover:text-white"}`}
                >
                  Workspace
                </Link>
                <Link href="/verify" className="min-h-11 whitespace-nowrap leading-[44px] hover:text-white">
                  Verify
                </Link>
                <GithubNavLink />
              </>
            )}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <NetworkBadge />
            {isHome ? (
              <Link
                href="/demo"
                className="hidden min-h-11 items-center whitespace-nowrap rounded-lg border border-line px-3 py-2 text-[13px] font-semibold text-white sm:inline-flex hover:bg-graphite"
              >
                Open workspace ↗
              </Link>
            ) : (
              <CopyLinkButton />
            )}
          </div>
        </div>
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
      className="min-h-11 whitespace-nowrap rounded-lg border border-line px-3 py-2 text-[13px] font-semibold text-white hover:bg-graphite"
      onClick={() => {
        const url = `${window.location.origin}/escrow/${id}`;
        void navigator.clipboard.writeText(url);
      }}
    >
      Copy link
    </button>
  );
}