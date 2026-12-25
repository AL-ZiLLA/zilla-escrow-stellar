"use client";

import type { AgreementView, AuditEvent } from "@/lib/stellar/backend";
import { EscrowWorkspaceLayout } from "./EscrowWorkspaceLayout";

export function EscrowWorkspaceClient({
  agreement,
  events,
  illustrative,
  summaryOnly,
  confirmedOnChainCount,
  contractHeadLabel,
  proofTxHash,
  actions,
}: {
  agreement: AgreementView;
  events: AuditEvent[];
  illustrative?: boolean;
  summaryOnly?: boolean;
  confirmedOnChainCount?: number;
  contractHeadLabel?: string;
  proofTxHash?: string;
  actions?: React.ReactNode;
}) {
  const settled = agreement.milestones.every((m) =>
    ["released", "resolved", "refunded"].includes(m.status),
  );

  return (
    <EscrowWorkspaceLayout
      agreement={agreement}
      events={events}
      illustrative={illustrative}
      vaultPose={settled ? "settled" : "exploded"}
      vaultMotion="idle"
      summaryOnly={summaryOnly}
      confirmedOnChainCount={confirmedOnChainCount}
      contractHeadLabel={contractHeadLabel}
      proofTxHash={
        proofTxHash ?? events.find((e) => e.action === "proof" && e.milestoneIndex === 0)?.txHash
      }
      actions={actions}
    />
  );
}