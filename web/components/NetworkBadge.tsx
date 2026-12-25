export function NetworkBadge() {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border border-line/80 px-2.5 py-1 text-[11px] font-semibold text-secondary">
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden className="shrink-0 text-white/80">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <ellipse cx="12" cy="12" rx="9" ry="3.5" fill="none" stroke="currentColor" strokeWidth="1" />
        <path d="M12 3v18" stroke="currentColor" strokeWidth="1" />
      </svg>
      Stellar Testnet
    </span>
  );
}