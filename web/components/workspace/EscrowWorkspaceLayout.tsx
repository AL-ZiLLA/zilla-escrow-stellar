"use client";

import dynamic from "next/dynamic";
import type { AgreementView, AuditEvent } from "@/lib/stellar/backend";
import { agreementFinancials, agreementSettledLabel } from "@/lib/demo/escrow-metrics";
import { MilestonesPanel } from "./MilestonesPanel";
import { TransactionReceiptsRail } from "./TransactionReceiptsRail";
import type { VaultMotionCue, VaultPose } from "@/components/vault/VaultScene";
import { VaultCalloutLabels, VaultCallouts } from "@/components/vault/VaultCallouts";

const VaultScene = dynamic(() => import("@/components/vault/VaultScene").then((m) => m.VaultScene), {
  ssr: false,
  loading: () => <div className="min-h-[180px] animate-pulse rounded-xl bg-graphite" />,
});

export function EscrowWorkspaceLayout({
  agreement,
  events,
  illustrative = false,
  vaultPose,
  vaultMotion = "idle",
  showVaultCallouts = false,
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
  showVaultCallouts?: boolean;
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

  return (
    <div className="min-w-0 space-y-6 pb-24 lg:pb-6">
      <div aria-live="polite" className="sr-only">
        {liveRegion}
      </div>
      <header className="flex min-w-0 flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-[40px] font-extrabold leading-tight text-white max-md:text-[28px]">
              Agreement #{agreement.id}
            </h1>
            {statusPill ?? (
              <span className="inline-flex items-center gap-1 rounded-full border border-mint/40 bg-mint/10 px-3 py-1 text-[14px] font-semibold text-mint">
                ✓ {settled}
              </span>
            )}
          </div>
          {contractHeadLabel && (
            <p className="mt-1 break-all font-mono text-[12px] text-secondary">{contractHeadLabel}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </header>

      <section className="grid min-w-0 gap-4 rounded-2xl border border-line bg-graphite/50 p-4 md:grid-cols-[minmax(0,340px)_1fr]">
        <div className="relative mx-auto w-full max-w-[300px]">
          <VaultScene pose={vaultPose} motionCue={vaultMotion} compact={vaultPose === "settled"} className="aspect-square w-full" />
          {showVaultCallouts && (
            <>
              <VaultCallouts visible />
              <VaultCalloutLabels visible />
            </>
          )}
        </div>
        <dl className="grid min-w-0 grid-cols-2 gap-px bg-line/60 md:grid-cols-4">
          {[
            { label: "Total funded", value: `${fin.fundedNum} XLM` },
            { label: "Paid to provider", value: `${fin.providerNum} XLM` },
            { label: "Returned to client", value: `${fin.clientNum} XLM` },
            { label: "In escrow", value: `${fin.heldNum} XLM` },
          ].map((cell) => (
            <div key={cell.label} className="min-w-0 bg-graphite px-4 py-5">
              <dt className="text-[13px] text-secondary">{cell.label}</dt>
              <dd className="font-display text-[36px] font-extrabold tabular-nums text-white max-md:text-[28px]">
                {cell.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {children}

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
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
        />
      </div>
    </div>
  );
}