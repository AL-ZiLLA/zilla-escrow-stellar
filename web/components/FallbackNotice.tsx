export function FallbackNotice() {
  return (
    <div
      role="status"
      className="border-b border-amber-600/40 bg-amber-950/40 px-4 py-2 text-center text-[13px] text-amber-100"
    >
      Fallback mode: Stellar Claimable Balances — reduced flow (no on-chain proof check or dispute logic).
    </div>
  );
}