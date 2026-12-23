import { AuditTrail } from "@/components/AuditTrail";
import { MilestoneStepper } from "@/components/MilestoneStepper";
import type { AgreementView } from "@/lib/stellar/backend";

function placeholderAgreement(id: string): AgreementView {
  return {
    id,
    provider: "G_READONLY",
    client: "G_READONLY",
    agent: "G_READONLY",
    arbiter: "G_READONLY",
    milestones: [
      { index: 0, amount: "10 XLM", status: "released", dueLedger: 0 },
      { index: 1, amount: "5 XLM", status: "resolved", dueLedger: 0 },
    ],
  };
}

export default async function EscrowReadOnlyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const agreement = placeholderAgreement(id);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div>
        <h1 className="text-[24px] font-semibold">Agreement #{id}</h1>
        <p className="mt-1 text-[13px] text-muted">Shareable judge view (read-only).</p>
        <div className="mt-6">
          <MilestoneStepper agreement={agreement} activeIndex={0} />
        </div>
      </div>
      <AuditTrail events={[]} />
    </div>
  );
}