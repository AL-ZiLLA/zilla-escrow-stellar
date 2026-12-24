import Link from "next/link";
import { BackendBadge } from "./BackendBadge";
import { NetworkBadge } from "./NetworkBadge";

export function Header({ backendMode }: { backendMode: "soroban" | "claimable" }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-4 px-4 md:px-6">
        <Link href="/" className="flex items-center gap-3" aria-label="Zilla Escrow home">
          <span className="relative flex h-8 w-8 items-center justify-center border-2 border-zilla">
            <span className="absolute h-1 w-3 bg-white top-1" />
            <span className="text-zilla text-lg leading-none">⚡</span>
            <span className="absolute h-1 w-3 bg-white bottom-1" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-primary">
            Zilla Escrow · Stellar
          </span>
        </Link>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <NetworkBadge />
          <BackendBadge mode={backendMode} />
          <Link
            href="/demo?run=auto"
            className="rounded-md bg-zilla px-3 py-1.5 text-[13px] font-semibold text-white shadow-sm transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zilla"
          >
            Run demo
          </Link>
        </div>
      </div>
    </header>
  );
}