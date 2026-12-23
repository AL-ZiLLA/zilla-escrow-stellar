import { getBackendFromEnv } from "@/lib/stellar/backend";

export function BackendBadge() {
  const backend = getBackendFromEnv();
  const label =
    backend === "claimable" ? "Claimable Balances (fallback)" : "Soroban";
  return (
    <span className="inline-flex items-center rounded-md border border-border bg-raised px-2.5 py-0.5 font-mono text-[11px] text-secondary">
      {label}
    </span>
  );
}