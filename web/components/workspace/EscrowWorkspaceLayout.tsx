"use client";

import dynamic from "next/dynamic";
import type { AgreementView, AuditEvent } from "@/lib/stellar/backend";
import { agreementFinancials, agreementSettledLabel, allMilestonesTerminal } from "@/lib/demo/escrow-metrics";
import { MilestonesPanel } from "./MilestonesPanel";
import { TransactionReceiptsRail } from "./TransactionReceiptsRail";
import type { VaultMotionCue, VaultPose } from "@/components/vault/VaultScene";

const VaultScene = dynamic(() => import("@/components/vault/VaultScene").then((m) => m.VaultScene), {
  ssr: false,
  loading: () => <div className="aspect-square min-h-[140px] w-full bg-transparent" />,
});

export function EscrowWorkspaceLayout({
  agreement,
  events,
  illustrative = false,
  vaultPose,
  vaultMotion = "idle",
  liveRegion,
  actions,
  statusPill,
  summaryOnly,
  confirmedOnChainCount,
  contractHeadLabel,
  proofTxHash,
  children,
}: {
  agreement: AgreementView;
  events: AuditEvent[];
  illustrative?: boolean;
  vaultPose: VaultPose;
  vaultMotion?: VaultMotionCue;
  liveRegion?: string;
  actions?: React.ReactNode;
  statusPill?: React.ReactNode;
  summaryOnly?: boolean;
  confirmedOnChainCount?: number;
  contractHeadLabel?: string;
  proofTxHash?: string;
  children?: React.ReactNode;
}) {
  const fin = agreementFinancials(agreement);
  const settled = agreementSettledLabel(agreement);
  const isSettled = allMilestonesTerminal(agreement);

  return (
    <div className="min-w-0 space-y-5 pb-24 lg:pb-4">
      <div aria-live="polite" className="sr-only">
        {liveRegion}
      </div>
      <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <h1 className="font-display text-[40px] font-extrabold leading-tight text-white max-md:text-[28px]">
            Agreement #{agreement.id}
          </h1>
          {statusPill ?? (
            <span className="inline-flex items-center gap-1 text-[15px] font-semibold text-mint">
              <span aria-hidden>✓</span> {settled}
            </span>
          )}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </header>
      {contractHeadLabel && (
        <p className="-mt-2 break-all font-mono text-[12px] text-secondary">{contractHeadLabel}</p>
      )}

      <section className="grid min-w-0 gap-0 overflow-hidden rounded-2xl border border-line bg-graphite md:grid-cols-[minmax(0,280px)_1fr]">
        <div className="flex items-center justify-center overflow-hidden bg-graphite px-2 py-4">
          <VaultScene
            pose={vaultPose}
            motionCue={vaultMotion}
            compact={vaultPose === "settled"}
            stage="graphite"
            className="w-full max-w-[220px]"
          />
        </div>
        <div className="grid min-w-0 grid-cols-2 md:grid-cols-4">
          {[
            { label: "Total funded", value: `${fin.fundedNum} XLM` },
            { label: "Paid to provider", value: `${fin.providerNum} XLM` },
            { label: "Returned to client", value: `${fin.clientNum} XLM` },
            { label: "In escrow", value: `${fin.heldNum} XLM` },
          ].map((cell, i) => (
            <div
              key={cell.label}
              className={`min-w-0 px-4 py-4 ${i > 0 ? "md:border-l md:border-line/70" : ""} ${i % 2 === 1 ? "border-l border-line/70 md:border-l-0" : ""}`}
            >
              <p className="text-[12px] text-secondary">{cell.label}</p>
              <p className="font-display text-[32px] font-extrabold tabular-nums text-white max-md:text-[26px]">
                {cell.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {children}

      <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <MilestonesPanel
          agreement={agreement}
          illustrative={illustrative}
          proofTxHash={proofTxHash}
          defaultExpanded={illustrative ? 1 : 0}
        />
        <TransactionReceiptsRail
          events={events}
          confirmedCount={confirmedOnChainCount}
          summaryOnly={summaryOnly}
          agreementSettled={isSettled}
          onChainHead={agreement.auditHead}
          onChainEventCount={agreement.eventSeq ?? confirmedOnChainCount}
        />
      </div>
    </div>
  );
}