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
  if (e.action === "funded" && e.milestoneIndex === 1)
    return "Milestone 2 funded";
  if (e.action === "funded" && e.milestoneIndex === 0)
    return "Milestone 1 funded";
  return ACTION_LABELS[e.action] ?? e.action;
}

function ReceiptLink({ hash, label }: { hash: string; label: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(hash);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt("Copy full transaction hash", hash);
    }
  }
  return (
    <div className="receipt-links">
      <button
        type="button"
        onClick={copy}
        aria-label={"Copy full transaction hash " + hash}
        title={hash}
        aria-live="polite"
      >
        {copied ? "Copied" : truncateHash(hash, 6, 6)}
      </button>
      <a
        href={txUrl(hash)}
        aria-label={"View on Stellar Expert — " + label}
        target="_blank"
        rel="noreferrer"
      >
        ↗
      </a>
    </div>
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
  const count =
    confirmedCount ?? events.filter((e) => e.txHash && !e.simulated).length;
  const summary = summaryOnly && !!onChainHead;
  return (
    <section
      className="receipt-rail"
      id="receipts"
      aria-label="Transaction receipts"
    >
      <header>
        <h2>Transaction receipts</h2>
        <span className={count ? "success" : "pending"}>
          {count > 0 && <i className="check" />}
          {count} {summary ? "committed · summary only" : "confirmed"}
        </span>
      </header>
      {summary ? (
        <div className="summary">
          <p>{onChainEventCount ?? count} events confirmed on-chain</p>
          <code>{onChainHead}</code>
          <a href={contractUrl(CONTRACT_ID)} target="_blank" rel="noreferrer">
            View contract on Stellar Expert ↗
          </a>
        </div>
      ) : events.length === 0 ? (
        <p className="summary">
          {agreementSettled
            ? "Transaction list unavailable."
            : "Confirmed Testnet receipts appear here as the run progresses."}
        </p>
      ) : (
        <ol>
          {events.map((e) => {
            const confirmed = !!e.txHash && !e.simulated;
            return (
              <li key={e.id} data-event={confirmed ? e.action : undefined}>
                <i className={confirmed ? "check" : "unconfirmed"} />
                <span>{rowLabel(e)}</span>
                {e.txHash && confirmed ? (
                  <ReceiptLink hash={e.txHash} label={rowLabel(e)} />
                ) : (
                  <small className="pending">
                    {e.simulated ? "Simulated demo — not on-chain" : "Pending"}
                  </small>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
