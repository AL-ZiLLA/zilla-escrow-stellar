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
import testnet from "@/lib/deployments/testnet.json";
import type { AuditEvent } from "@/lib/stellar/backend";
import { truncateHash } from "@/lib/stellar/explorer";

function resolveContractId(): string | undefined {
  const fromEnv = process.env.NEXT_PUBLIC_CONTRACT_ID?.trim();
  if (fromEnv) return fromEnv;
  const dep = testnet as { contractId?: string | null };
  return dep.contractId ?? undefined;
}

async function loadAgreement(id: string): Promise<{ agreement: AgreementView; fromChain: boolean } | null> {
  const contractId = resolveContractId();
  if (contractId) {
    const onChain = await fetchAgreementFromChain(contractId, id);
    if (onChain) return { agreement: onChain, fromChain: true };
  }
  const demo = await resolveDemoAgreement(id);
  if (demo) return { agreement: demo, fromChain: false };
  return null;
}

export default async function EscrowReadOnlyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await loadAgreement(id);
  if (!loaded) notFound();

  const { agreement, fromChain } = loaded;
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
      liveChain: fromChain,
      scopeHashHex: "",
    }));

  const verifiedLabel = fromChain
    ? agreement.auditHead
      ? `On-chain audit head · ${agreement.eventSeq ?? "?"} events (${truncateHash(agreement.auditHead, 8, 8)})`
      : "Loaded from Soroban testnet"
    : "audit chain verified ✓ (simulated SHA-256 demo)";

  const onChainAudit =
    fromChain && events.length === 0 && agreement.auditHead
      ? {
          eventSeq: agreement.eventSeq ?? 0,
          auditHead: agreement.auditHead,
        }
      : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div>
        <h1 className="text-[24px] font-semibold">Agreement #{id}</h1>
        <p className="mt-1 text-[13px] text-muted">
          Shareable judge view ·{" "}
          <Link href="/demo" className="text-funded underline">
            Open demo workspace
          </Link>
          {fromChain && (
            <>
              {" "}
              · <span data-testid="escrow-on-chain">Soroban testnet (read-only)</span>
            </>
          )}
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
          {fromChain && agreement.auditHead && (
            <div className="md:col-span-2">
              <dt className="text-muted">On-chain audit head</dt>
              <dd data-testid="escrow-audit-head" className="break-all">
                {agreement.auditHead}
              </dd>
            </div>
          )}
        </dl>
        <div className="mt-6" data-testid="escrow-milestones">
          <MilestoneStepper agreement={agreement} activeIndex={0} />
        </div>
      </div>
      <AuditTrail
        events={events}
        verified={fromChain ? !!agreement.auditHead : chainVerified}
        verifiedLabel={verifiedLabel}
        onChainAudit={onChainAudit}
      />
    </div>
  );
}