import type { PolicyCheck } from "@/lib/stellar/backend";

const DEFAULT_CHECKS = [
  { id: "funded", label: "Milestone funded" },
  { id: "proof", label: "Proof hash on-chain" },
  { id: "order", label: "Prior milestones complete" },
  { id: "dispute", label: "Not in dispute" },
  { id: "due", label: "Due date rules satisfied" },
];

export function PolicyGatePanel({ policy }: { policy: PolicyCheck | null }) {
  const passed = policy?.passed ?? false;
  const items = policy?.checks ?? DEFAULT_CHECKS.map((c) => ({ ...c, ok: false }));

  return (
    <section className="rounded-lg border border-border bg-surface p-4" aria-labelledby="policy-title">
      <h2 id="policy-title" className="text-[15px] font-semibold text-primary">
        Policy gate
      </h2>
      <p className="mt-1 text-[13px] text-secondary">Deterministic checks before client release.</p>
      <ul className="mt-3 space-y-2">
        {items.map((row) => (
          <li key={row.id} className="flex items-center gap-2 text-[13px]">
            <span aria-hidden className={row.ok ? "text-success" : "text-muted"}>
              {row.ok ? "✓" : "○"}
            </span>
            <span className={row.ok ? "text-primary" : "text-secondary"}>{row.label}</span>
          </li>
        ))}
      </ul>
      {policy && (
        <p
          className={`mt-3 text-[13px] font-semibold ${passed ? "text-success" : "text-error"}`}
          role="status"
        >
          {passed ? "Policy gate PASS" : `Policy gate FAIL (code ${policy.reasonCode})`}
        </p>
      )}
      {policy && !passed && policy.reasons.length > 0 && (
        <p className="mt-1 text-[12px] text-secondary">{policy.reasons.join(" · ")}</p>
      )}
    </section>
  );
}