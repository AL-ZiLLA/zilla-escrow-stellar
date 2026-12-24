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
import { curatedAgreement11View } from "@/lib/demo/curated-agreements";
import { CONTRACT_ID } from "@/lib/design/tokens";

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
  if (id === "11") return { agreement: curatedAgreement11View(), fromChain: true };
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
  const summaryOnly = fromChain && events.length === 0 && !!agreement.auditHead;
  const eventSeq = agreement.eventSeq ?? (summaryOnly ? 8 : events.length);

  return (
    <div className="min-w-0" id="receipts">
      <EscrowWorkspaceClient
        agreement={agreement}
        events={events}
        illustrative={id === "11"}
        summaryOnly={summaryOnly}
        confirmedOnChainCount={eventSeq}
        contractHeadLabel={
          fromChain && agreement.auditHead
            ? `Contract head read · ${eventSeq} events · ${agreement.auditHead}`
            : undefined
        }
        actions={
          <>
            <Link
              href="/demo"
              className="min-h-11 rounded-lg border border-line px-4 py-2 text-[14px] font-semibold text-white"
            >
              Open workspace
            </Link>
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