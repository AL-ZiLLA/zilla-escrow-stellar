"use client";

import { useState } from "react";
import type { AuditEvent } from "@/lib/stellar/backend";
import { truncateHash, txUrl, contractUrl } from "@/lib/stellar/explorer";
import { CONTRACT_ID } from "@/lib/design/tokens";

const ACTION_LABELS: Record<string, string> = {
  resolved: "Dispute resolved",
  disputed: "Dispute opened",
  funded: "Milestone funded",
  released: "Payment released",
  proof: "Proof submitted",
  accepted: "Scope accepted",
  created: "Agreement created",
  refunded: "Timeout refund",
};

function rowLabel(e: AuditEvent): string {
  if (e.action === "funded" && e.milestoneIndex === 1) return "Milestone 2 funded";
  if (e.action === "funded" && e.milestoneIndex === 0) return "Milestone 1 funded";
  return ACTION_LABELS[e.action] ?? e.action;
}

function ExplorerArrow({ hash }: { hash: string }) {
  return (
    <a
      href={txUrl(hash)}
      target="_blank"
      rel="noopener noreferrer"
      className="text-mint hover:text-white"
      aria-label="View on Stellar Expert"
    >
      ↗
    </a>
  );
}

function CopyHash({ hash }: { hash: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="sr-only focus:not-sr-only focus:ml-1 focus:rounded focus:border focus:border-line focus:px-1 focus:text-[11px]"
      aria-label={`Copy full transaction hash ${hash}`}
      onClick={() => {
        void navigator.clipboard.writeText(hash);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? "Copied" : "Copy hash"}
    </button>
  );
}

export function TransactionReceiptsRail({
  events,
  confirmedCount,
  summaryOnly,
  agreementSettled,
  onChainHead,
  onChainEventCount,
}: {
  events: AuditEvent[];
  confirmedCount?: number;
  summaryOnly?: boolean;
  agreementSettled?: boolean;
  onChainHead?: string;
  onChainEventCount?: number;
}) {
  const live = events.filter((e) => e.txHash && !e.simulated);
  const count = confirmedCount ?? live.length;
  const badge = summaryOnly ? `${count} committed · summary only` : `${count} confirmed`;

  const emptySettled = events.length === 0 && agreementSettled;

  return (
    <section className="min-w-0" aria-label="Transaction receipts" id="receipts">
      <header className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="font-display text-[26px] font-extrabold text-white max-md:text-[20px]">Transaction receipts</h2>
        <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-mint">
          <span aria-hidden>✓</span> {badge}
        </span>
      </header>
      <div className="relative pl-8">
        <div className="absolute bottom-2 left-[11px] top-2 w-px bg-mint/45" aria-hidden />
        {emptySettled ? (
          <div className="py-4 text-[14px] text-secondary">
            <p className="font-semibold text-white">
              {onChainEventCount ?? count} events confirmed on-chain
            </p>
            {onChainHead && (
              <p className="mt-2 break-all font-mono text-[11px] text-secondary">{onChainHead}</p>
            )}
            <p className="mt-3">
              <a href={contractUrl(CONTRACT_ID)} className="text-mint underline" target="_blank" rel="noreferrer">
                View contract on Stellar Expert ↗
              </a>
            </p>
          </div>
        ) : events.length === 0 ? (
          <p className="py-4 text-[14px] text-secondary">Confirmed Testnet receipts appear here as the run progresses.</p>
        ) : (
          <ol className="m-0 list-none space-y-0 p-0">
            {events.map((e) => (
              <li key={e.id} className="relative border-b border-line/40 py-3 last:border-0">
                <span
                  className="absolute -left-[1.35rem] top-[1.1rem] flex h-4 w-4 items-center justify-center rounded-full bg-ink text-[9px] text-mint ring-1 ring-mint/50"
                  aria-hidden
                >
                  ✓
                </span>
                <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="text-[15px] font-semibold text-white">{rowLabel(e)}</p>
                  {e.txHash && !e.simulated ? (
                    <span className="flex min-w-0 items-center gap-1 font-mono text-[12px] text-secondary">
                      <span className="truncate" title={e.txHash}>
                        {truncateHash(e.txHash, 6, 6)}
                      </span>
                      <ExplorerArrow hash={e.txHash} />
                      <CopyHash hash={e.txHash} />
                    </span>
                  ) : e.simulated ? (
                    <span className="text-[12px] text-amber">Simulated demo — not on-chain</span>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}