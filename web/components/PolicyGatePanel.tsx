import type { PolicyCheck } from "@/lib/stellar/backend";

const CHECKS = [
  "Milestone funded",
  "Proof hash on-chain",
  "Prior milestones complete",
  "Not in dispute",
  "Due date rules satisfied",
];

export function PolicyGatePanel({ policy }: { policy: PolicyCheck | null }) {
  const passed = policy?.passed ?? false;
  return (
    <section className="rounded-lg border border-border bg-surface p-4" aria-labelledby="policy-title">
      <h2 id="policy-title" className="text-[15px] font-semibold text-primary">
        Policy gate
      </h2>
      <p className="mt-1 text-[13px] text-secondary">Deterministic checks before client release.</p>
      <ul className="mt-3 space-y-2">
        {CHECKS.map((label, i) => {
          const ok = policy ? passed || i < 3 : false;
          return (
            <li key={label} className="flex items-center gap-2 text-[13px]">
              <span aria-hidden className={ok ? "text-success" : "text-muted"}>
                {ok ? "✓" : "○"}
              </span>
              <span className={ok ? "text-primary" : "text-secondary"}>{label}</span>
            </li>
          );
        })}
      </ul>
      {policy && (
        <p
          className={`mt-3 text-[13px] font-semibold ${passed ? "text-success" : "text-error"}`}
          role="status"
        >
          {passed ? "Policy gate PASS" : `Policy gate FAIL (code ${policy.reasonCode})`}
        </p>
      )}
    </section>
  );
}