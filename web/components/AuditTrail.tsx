"use client";

import { useState } from "react";
import type { AuditEvent } from "@/lib/stellar/backend";
import { truncateHash } from "@/lib/stellar/explorer";
import { TxLink } from "./TxLink";

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="ml-1 rounded border border-border px-1.5 py-0.5 text-[11px] text-secondary hover:text-primary"
      onClick={() => {
        void navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function AuditEventRow({ event }: { event: AuditEvent }) {
  return (
    <li className="border-b border-border py-3 last:border-0">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[13px] font-semibold text-primary">{event.action}</p>
          {event.detail && <p className="text-[12px] text-secondary">{event.detail}</p>}
          {event.milestoneIndex !== undefined && (
            <p className="text-[12px] text-muted">Milestone {event.milestoneIndex + 1}</p>
          )}
        </div>
        {event.txHash && <TxLink hash={event.txHash} simulated={event.simulated} />}
      </div>
      {event.chainHash && (
        <p className="mt-1 font-mono text-[11px] text-muted">
          chain {truncateHash(event.chainHash, 8, 8)}
          <CopyButton value={event.chainHash} />
        </p>
      )}
    </li>
  );
}

export function AuditTrail({
  events,
  verified,
  verifiedLabel,
}: {
  events: AuditEvent[];
  verified?: boolean;
  verifiedLabel?: string;
}) {
  return (
    <>
      <aside className="hidden h-full flex-col rounded-lg border border-border bg-surface lg:flex">
        <AuditTrailInner events={events} verified={verified} verifiedLabel={verifiedLabel} />
      </aside>
      <div className="fixed inset-x-0 bottom-0 z-30 max-h-[45vh] overflow-hidden rounded-t-xl border border-border bg-surface shadow-2xl lg:hidden">
        <div className="border-b border-border px-4 py-2 text-center text-[12px] text-muted">Audit trail</div>
        <AuditTrailInner events={events} verified={verified} verifiedLabel={verifiedLabel} compact />
      </div>
    </>
  );
}

function AuditTrailInner({
  events,
  verified,
  verifiedLabel,
  compact,
}: {
  events: AuditEvent[];
  verified?: boolean;
  verifiedLabel?: string;
  compact?: boolean;
}) {
  return (
    <>
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-[15px] font-semibold text-primary">Audit trail</h2>
        {verified && (
          <p className="text-[12px] text-success" role="status">
            {verifiedLabel ?? "audit chain verified ✓ (simulated demo)"}
          </p>
        )}
      </div>
      <ul className={`flex-1 overflow-y-auto px-4 ${compact ? "max-h-[36vh]" : "max-h-[480px]"}`}>
        {events.length === 0 ? (
          <li className="py-6 text-[13px] text-muted">Events appear here as the demo runs.</li>
        ) : (
          events.map((e) => <AuditEventRow key={e.id} event={e} />)
        )}
      </ul>
    </>
  );
}