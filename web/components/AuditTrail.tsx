import type { AuditEvent } from "@/lib/stellar/backend";
import { truncateHash } from "@/lib/stellar/explorer";
import { TxLink } from "./TxLink";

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
        {event.txHash && <TxLink hash={event.txHash} />}
      </div>
      {event.chainHash && (
        <p className="mt-1 font-mono text-[11px] text-muted">chain {truncateHash(event.chainHash, 8, 8)}</p>
      )}
    </li>
  );
}

export function AuditTrail({ events, verified }: { events: AuditEvent[]; verified?: boolean }) {
  return (
    <aside className="flex h-full flex-col rounded-lg border border-border bg-surface">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-[15px] font-semibold text-primary">Audit trail</h2>
        {verified && (
          <p className="text-[12px] text-success" role="status">
            audit chain verified ✓
          </p>
        )}
      </div>
      <ul className="max-h-[480px] flex-1 overflow-y-auto px-4">
        {events.length === 0 ? (
          <li className="py-6 text-[13px] text-muted">Events appear here as the demo runs.</li>
        ) : (
          events.map((e) => <AuditEventRow key={e.id} event={e} />)
        )}
      </ul>
    </aside>
  );
}