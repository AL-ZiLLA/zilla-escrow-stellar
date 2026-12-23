import { truncateHash, txUrl } from "@/lib/stellar/explorer";

export function TxLink({ hash }: { hash: string }) {
  return (
    <a
      href={txUrl(hash)}
      target="_blank"
      rel="noopener noreferrer"
      className="font-mono text-[13px] text-funded hover:underline"
    >
      {truncateHash(hash)} ↗
    </a>
  );
}