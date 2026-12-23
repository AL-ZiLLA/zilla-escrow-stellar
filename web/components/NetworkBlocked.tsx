export function NetworkBlocked({ reason }: { reason: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-6 text-center">
      <div className="max-w-md space-y-4">
        <h1 className="text-[24px] font-semibold text-error">Network blocked</h1>
        <p className="text-[15px] text-secondary">{reason}</p>
        <p className="text-[13px] text-muted">
          Zilla Escrow hackathon builds are testnet-only. Set <code>NEXT_PUBLIC_STELLAR_NETWORK=testnet</code>.
        </p>
      </div>
    </div>
  );
}