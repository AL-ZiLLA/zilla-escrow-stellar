import type { AgreementView, AuditEvent } from "@/lib/stellar/backend";
import { isCuratedAgreement11Scope } from "@/lib/demo/curated-chain-scope";

/** Event count from live chain read or indexed session — never fabricate 8 for unknown agreements. */
export function resolveOnChainEventCount(
  agreement: AgreementView,
  events: AuditEvent[],
  agreementId: string,
): number | undefined {
  if (agreement.eventSeq !== undefined && Number.isFinite(agreement.eventSeq)) {
    return agreement.eventSeq;
  }
  const fromEvents = events.filter((e) => e.txHash && !e.simulated).length;
  if (fromEvents > 0) return fromEvents;
  if (isCuratedAgreement11Scope({ agreementId }) && agreement.auditHead) {
    return 8;
  }
  return undefined;
}

export function formatContractHeadLabel(params: {
  fromChain: boolean;
  illustrative: boolean;
  agreement: AgreementView;
  events: AuditEvent[];
  agreementId: string;
}): string | undefined {
  const { fromChain, illustrative, agreement, events, agreementId } = params;
  const count = resolveOnChainEventCount(agreement, events, agreementId);
  const head = agreement.auditHead;

  if (illustrative && isCuratedAgreement11Scope({ agreementId }) && head) {
    const n = count ?? 8;
    return `Archived Testnet example · ${n} events · ${head.slice(0, 8)}…`;
  }

  if (fromChain && head && count !== undefined) {
    return `Contract head read · ${count} events · ${head.slice(0, 8)}…`;
  }

  if (fromChain && head && count === undefined) {
    return `Contract head read · ${head.slice(0, 8)}…`;
  }

  return undefined;
}