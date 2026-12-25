"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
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
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        aria-hidden
        className="opacity-80"
      >
        <path
          fill="currentColor"
          d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
        />
      </svg>
      GitHub ↗
    </a>
  );
}

export function SiteHeader({
  backendMode,
}: {
  backendMode: "soroban" | "claimable";
}) {
  const pathname = usePathname();
  const home = pathname === "/";
  const [how, setHow] = useState(false);
  const [menu, setMenu] = useState(false);
  return (
    <>
      <header
        className="mast"
        data-backend={backendMode}
        onKeyDown={(e) => {
          if (e.key === "Escape") setMenu(false);
        }}
      >
        <div>
          <ZillaLogo />
          <nav
            aria-label="Primary"
            id="navigation"
            data-open={menu}
            onClick={() => setMenu(false)}
          >
            {home && <button onClick={() => setHow(true)}>How it works</button>}
            <Link
              className={home ? "phone-only" : ""}
              href="/demo"
              aria-current={
                pathname.startsWith("/escrow") || pathname === "/demo"
                  ? "page"
                  : undefined
              }
            >
              Workspace
            </Link>
            <Link
              href="/verify"
              aria-current={pathname === "/verify" ? "page" : undefined}
            >
              Verify
            </Link>
            <GithubNavLink />
          </nav>
          <div className="network-tools">
            <NetworkBadge />
            {home ? (
              <Link className="outline-action" href="/demo">
                Open workspace ↗
              </Link>
            ) : pathname === "/demo" ? (
              <div id="demo-permalink" className="contents" />
            ) : (
              <CopyLinkButton
                key={pathname}
                id={pathname.match(/^\/escrow\/(\d+)$/)?.[1]}
              />
            )}
            <button
              className="phone-only menu"
              aria-controls="navigation"
              aria-expanded={menu}
              aria-label="Menu"
              onClick={() => setMenu(!menu)}
            >
              <svg
                aria-hidden
                width="22"
                height="22"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d={menu ? "M5 5l14 14M19 5 5 19" : "M2 8h20M2 16h20"} />
              </svg>
            </button>
          </div>
        </div>
      </header>
      <HowItWorksDialog open={how} onClose={() => setHow(false)} />
    </>
  );
}

// The demo owns the current ID. A portal keeps the header link in the
// same render as the agreement, including clearing it on a fresh run.
export function DemoPermalink({ id }: { id: string }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const path = usePathname();
  useEffect(
    () =>
      setSlot(
        path === "/demo" ? document.getElementById("demo-permalink") : null,
      ),
    [path],
  );
  return slot && /^\d+$/.test(id)
    ? createPortal(<CopyLinkButton id={id} key={id} />, slot)
    : null;
}

function CopyLinkButton({ id }: { id?: string }) {
  const [copied, setCopied] = useState(false);
  if (!id) return null;
  return (
    <button
      className="outline-action copy-link"
      aria-label={copied ? "Copied" : "Copy link"}
      onClick={async () => {
        const url = window.location.origin + "/escrow/" + id;
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          window.prompt("Copy agreement link", url);
        }
      }}
    >
      <svg
        width="23"
        height="23"
        aria-hidden
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
        fill="none"
      >
        <path
          d={
            copied
              ? "M4 11l6 6L21 5"
              : "M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2"
          }
        />
      </svg>
      <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
    </button>
  );
}
