import Link from "next/link";

export function ZillaLogo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="group flex min-h-11 min-w-11 items-center gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-vermilion" aria-label="Zilla Escrow home">
      <span className="relative flex h-11 w-11 shrink-0 items-center justify-center bg-cta-red">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden className="text-white">
          <path
            fill="currentColor"
            d="M4 4h9l-2 4h5L8 20h9l2-4h-5l6-12H4z"
          />
        </svg>
      </span>
      <span className="font-display whitespace-nowrap text-[17px] font-extrabold tracking-tight text-white sm:text-[18px]">
        Zilla Escrow
      </span>
    </Link>
  );
}