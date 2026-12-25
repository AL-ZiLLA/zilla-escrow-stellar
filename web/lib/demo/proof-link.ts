import type { AuditEvent } from "@/lib/stellar/backend";
import { CURATED_NETWORK } from "@/lib/demo/curated-chain-scope";
import { lookupCuratedTxHash } from "@/lib/demo/curated-tx-index";

/** Proof explorer link for M1 — never falls back to another agreement’s tx. */
export function resolveProofTxHash(params: {
  contractId: string;
  agreementId: string;
  events: AuditEvent[];
}): string | undefined {
  const fromSession = params.events.find(
    (e) => e.action === "proof" && e.milestoneIndex === 0 && e.txHash && !e.simulated,
  )?.txHash;
  if (fromSession) return fromSession;

  return lookupCuratedTxHash({
    network: CURATED_NETWORK,
    contractId: params.contractId,
    agreementId: params.agreementId,
    milestoneIndex: 0,
    action: "proof",
  });
}