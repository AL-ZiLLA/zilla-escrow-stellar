import Link from "next/link";
import { notFound } from "next/navigation";
import type { AgreementView, AuditEvent } from "@/lib/stellar/backend";
import {
  getDemoSession,
  resolveDemoAgreement,
  resolveDemoAuditEvents,
} from "@/lib/demo/agreement-store";
import { fetchAgreementFromChain } from "@/lib/stellar/contract-read";
import testnet from "@/lib/deployments/testnet.json";
import { EscrowWorkspaceClient } from "@/components/workspace/EscrowWorkspaceClient";
import { curatedAgreement11View, curatedAgreement11Events } from "@/lib/demo/curated-agreements";
import { CONTRACT_ID } from "@/lib/design/tokens";
import { contractUrl } from "@/lib/stellar/explorer";
import { resolveProofTxHash } from "@/lib/demo/proof-link";
import {
  formatContractHeadLabel,
  resolveOnChainEventCount,
} from "@/lib/demo/contract-head";
import { attachProviderBpsToAgreement } from "@/lib/demo/provider-bps";
import { isCuratedAgreement11Scope } from "@/lib/demo/curated-chain-scope";

function resolveContractId(): string | undefined {
  const fromEnv = process.env.NEXT_PUBLIC_CONTRACT_ID?.trim();
  if (fromEnv) return fromEnv;
  const dep = testnet as { contractId?: string | null };
  return dep.contractId ?? CONTRACT_ID;
}

async function loadAgreement(id: string): Promise<{ agreement: AgreementView; fromChain: boolean } | null> {
  const contractId = resolveContractId();
  if (contractId) {
    const onChain = await fetchAgreementFromChain(contractId, id);
    if (onChain) return { agreement: onChain, fromChain: true };
  }
  const demo = await resolveDemoAgreement(id);
  if (demo) return { agreement: demo, fromChain: false };
  if (isCuratedAgreement11Scope({ agreementId: id, contractId })) {
    return { agreement: curatedAgreement11View(), fromChain: false };
  }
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

  const contractId = resolveContractId() ?? CONTRACT_ID;
  const { fromChain } = loaded;
  let { agreement } = loaded;
  const session = getDemoSession(id);
  let events: AuditEvent[] = session?.events ?? resolveDemoAuditEvents(id);
  const illustrative = isCuratedAgreement11Scope({ agreementId: id, contractId });
  if (illustrative && events.length === 0) {
    events = curatedAgreement11Events();
  }

  agreement = attachProviderBpsToAgreement(agreement, events);

  const summaryOnly = fromChain && events.length === 0 && !!agreement.auditHead;
  const eventSeq = resolveOnChainEventCount(agreement, events, id);
  const proofTx = resolveProofTxHash({ contractId, agreementId: id, events });

  const contractHeadLabel = formatContractHeadLabel({
    fromChain,
    illustrative,
    agreement,
    events,
    agreementId: id,
  });

  return (
    <div className="min-w-0">
      <EscrowWorkspaceClient
        agreement={agreement}
        events={events}
        illustrative={illustrative}
        summaryOnly={summaryOnly}
        confirmedOnChainCount={eventSeq}
        contractHeadLabel={contractHeadLabel}
        proofTxHash={proofTx}
        actions={
          <>
            <a
              href={contractUrl(contractId)}
              target="_blank"
              rel="noreferrer"
              className="min-h-11 rounded-lg border border-line px-4 py-2 text-[14px] font-semibold text-white"
            >
              View contract ↗
            </a>
            <Link
              href="/demo?run=auto"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-cta-red px-4 py-2 text-[14px] font-semibold text-white"
            >
              ▶ Run new demo
            </Link>
          </>
        }
      />
    </div>
  );
}