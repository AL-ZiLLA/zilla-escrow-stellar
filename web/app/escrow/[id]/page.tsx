import Link from "next/link";
import { notFound } from "next/navigation";
import { AuditTrail } from "@/components/AuditTrail";
import { MilestoneStepper } from "@/components/MilestoneStepper";
import type { AgreementView } from "@/lib/stellar/backend";
import {
  getDemoSession,
  resolveDemoAgreement,
  resolveDemoAuditEvents,
} from "@/lib/demo/agreement-store";
import { verifyDemoAuditChain } from "@/lib/demo/simulator";
import { fetchAgreementFromChain } from "@/lib/stellar/contract-read";
import type { AuditEvent } from "@/lib/stellar/backend";

async function loadAgreement(id: string): Promise<AgreementView | null> {
  const contractId = process.env.NEXT_PUBLIC_CONTRACT_ID;
  if (contractId) {
    const onChain = await fetchAgreementFromChain(contractId, id);
    if (onChain) return onChain;
  }
  return resolveDemoAgreement(id);
}

export default async function EscrowReadOnlyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const agreement = await loadAgreement(id);
  if (!agreement) notFound();

  const session = getDemoSession(id);
  const events: AuditEvent[] = session?.events ?? resolveDemoAuditEvents(id);
  const chainVerified =
    events.length > 0 &&
    (await verifyDemoAuditChain({
      agreementId: id,
      agreement,
      events,
      auditHead: agreement.auditHead ?? "0".repeat(64),
      activeStep: 0,
      activeMilestone: 0,
      role: "client",
      policy: null,
      liveChain: false,
      scopeHashHex: "",
    }));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div>
        <h1 className="text-[24px] font-semibold">Agreement #{id}</h1>
        <p className="mt-1 text-[13px] text-muted">
          Shareable judge view ·{" "}
          <Link href="/demo" className="text-funded underline">
            Open demo workspace
          </Link>
        </p>
        <dl className="mt-4 grid gap-2 font-mono text-[12px] text-secondary md:grid-cols-2">
          <div>
            <dt className="text-muted">Provider</dt>
            <dd>{agreement.provider}</dd>
          </div>
          <div>
            <dt className="text-muted">Client</dt>
            <dd>{agreement.client}</dd>
          </div>
        </dl>
        <div className="mt-6">
          <MilestoneStepper agreement={agreement} activeIndex={0} />
        </div>
      </div>
      <AuditTrail
        events={events}
        verified={chainVerified}
        verifiedLabel="audit chain verified ✓ (simulated SHA-256 demo)"
      />
    </div>
  );
}