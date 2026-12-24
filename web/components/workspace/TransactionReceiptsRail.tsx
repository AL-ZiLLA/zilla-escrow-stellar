"use client";

import { useState } from "react";
import type { AuditEvent } from "@/lib/stellar/backend";
import { truncateHash } from "@/lib/stellar/explorer";
import { TxLink } from "@/components/TxLink";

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

function CopyHash({ hash }: { hash: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="ml-1 min-h-9 rounded border border-line px-2 text-[11px] text-secondary hover:text-white"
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
  headerExtra,
}: {
  events: AuditEvent[];
  confirmedCount?: number;
  summaryOnly?: boolean;
  headerExtra?: string;
}) {
  const live = events.filter((e) => e.txHash && !e.simulated);
  const count = confirmedCount ?? live.length;
  const badge = summaryOnly ? `${count} committed · summary only` : `${count} confirmed`;

  return (
    <section className="min-w-0 rounded-2xl border border-line bg-graphite/80" aria-label="Transaction receipts">
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <h2 className="font-display text-[26px] font-extrabold text-white max-md:text-[20px]">Transaction receipts</h2>
        <span className="inline-flex items-center gap-1 rounded-full border border-mint/40 bg-mint/10 px-2 py-0.5 text-[12px] font-semibold text-mint">
          ✓ {badge}
        </span>
        {headerExtra && <span className="text-[12px] text-secondary">{headerExtra}</span>}
      </header>
      <ol className="relative m-0 list-none border-l border-line/70 pl-6 pr-4 py-2">
        {events.length === 0 ? (
          <li className="py-6 text-[14px] text-secondary">Confirmed Testnet receipts appear here as the run progresses.</li>
        ) : (
          events.map((e) => (
            <li key={e.id} className="relative border-b border-line/50 py-3 last:border-0">
              <span className="absolute -left-[1.65rem] top-4 flex h-5 w-5 items-center justify-center rounded-full bg-mint/20 text-[10px] text-mint">
                ✓
              </span>
              <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-white">{rowLabel(e)}</p>
                  {e.detail && <p className="text-[12px] text-secondary">{e.detail}</p>}
                </div>
                <span className="flex min-w-0 flex-wrap items-center gap-1 font-mono text-[13px] text-secondary">
                  {e.txHash ? (
                    <>
                      <span className="truncate" title={e.txHash}>
                        {truncateHash(e.txHash, 6, 6)}
                      </span>
                      <TxLink hash={e.txHash} simulated={!!e.simulated} />
                      <CopyHash hash={e.txHash} />
                    </>
                  ) : (
                    <TxLink hash="" simulated />
                  )}
                </span>
              </div>
            </li>
          ))
        )}
      </ol>
    </section>
  );
}