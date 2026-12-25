import Link from "next/link";

export function ZillaLogo({ href = "/" }: { href?: string }) {
  return (
    <Link className="brand" aria-label="Zilla Escrow home" href={href}>
      <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden>
        <rect width="48" height="48" rx="4" fill="#ff352a" />
        <path fill="#fff" d="M6 18 43 6 23 29 39 29 6 42 24 19Z" />
      </svg>
      Zilla Escrow
    </Link>
  );
}
