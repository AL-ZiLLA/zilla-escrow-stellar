import { truncateHash, txUrl } from "@/lib/stellar/explorer";

export function TxLink({ hash, simulated }: { hash: string; simulated?: boolean }) {
  if (simulated || hash.length < 32) {
    return (
      <span className="text-[12px] font-medium text-pending" title="Not an on-chain transaction">
        Simulated demo — not on-chain
      </span>
    );
  }
  return (
    <a
      href={txUrl(hash)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 font-mono text-[13px] text-funded hover:underline"
    >
      {truncateHash(hash)}
      <span className="font-sans text-[12px]">View on Stellar Expert ↗</span>
    </a>
  );
}