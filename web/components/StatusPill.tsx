import type { MilestoneStatus } from "@/lib/stellar/backend";

const STYLES: Record<MilestoneStatus, { className: string; label: string }> = {
  created: { className: "bg-border text-secondary", label: "Created" },
  accepted: { className: "bg-border text-secondary", label: "Accepted" },
  funded: { className: "bg-funded/20 text-funded", label: "Funded" },
  proof_submitted: { className: "bg-pending/20 text-pending", label: "Proof" },
  released: { className: "bg-success/20 text-success", label: "Released" },
  refunded: { className: "bg-refunded/20 text-refunded", label: "Refunded" },
  disputed: { className: "bg-dispute/20 text-dispute", label: "Disputed" },
  resolved: { className: "bg-success/20 text-success", label: "Resolved" },
};

export function StatusPill({ status }: { status: MilestoneStatus }) {
  const s = STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium ${s.className}`}>
      <span aria-hidden>{status === "released" ? "✓" : status === "disputed" ? "⚑" : "●"}</span>
      {s.label}
    </span>
  );
}