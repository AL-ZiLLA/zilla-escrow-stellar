import type { EscrowRole } from "@/lib/stellar/backend";

const ROLES: { id: EscrowRole; label: string }[] = [
  { id: "client", label: "Client" },
  { id: "provider", label: "Provider" },
  { id: "agent", label: "Agent" },
  { id: "arbiter", label: "Arbiter" },
];

export function RoleSwitcher({
  value,
  onChange,
}: {
  value: EscrowRole;
  onChange: (r: EscrowRole) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-surface p-1" role="tablist" aria-label="Active role">
      {ROLES.map((r) => (
        <button
          key={r.id}
          type="button"
          role="tab"
          aria-selected={value === r.id}
          onClick={() => onChange(r.id)}
          className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zilla ${
            value === r.id ? "bg-raised text-primary" : "text-secondary hover:text-primary"
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}