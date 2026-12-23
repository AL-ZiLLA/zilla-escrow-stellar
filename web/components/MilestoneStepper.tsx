import type { AgreementView } from "@/lib/stellar/backend";
import { StatusPill } from "./StatusPill";

export function MilestoneStepper({
  agreement,
  activeIndex,
}: {
  agreement: AgreementView;
  activeIndex: number;
}) {
  return (
    <ol className="space-y-3">
      {agreement.milestones.map((m) => (
        <li
          key={m.index}
          className={`rounded-lg border p-3 ${
            m.index === activeIndex ? "border-zilla bg-raised" : "border-border bg-surface"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-primary">Milestone {m.index + 1}</span>
            <StatusPill status={m.status} />
          </div>
          <p className="mt-1 font-mono text-[13px] tabular-nums text-secondary">{m.amount} XLM</p>
          <p className="text-[12px] text-muted">Due ledger {m.dueLedger}</p>
        </li>
      ))}
    </ol>
  );
}