"use client";

import { eventCue } from "@/components/vault/motion";
import { DemoPermalink } from "@/components/SiteHeader";
import type { AgreementView, AuditEvent } from "@/lib/stellar/backend";
import {
  agreementFinancials,
  agreementSettledLabel,
  allMilestonesTerminal,
} from "@/lib/demo/escrow-metrics";
import { MilestonesPanel } from "./MilestonesPanel";
import { TransactionReceiptsRail } from "./TransactionReceiptsRail";
import {
  VaultScene,
  type VaultMotionCue,
  type VaultPose,
} from "@/components/vault/VaultScene";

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

  const resolved = agreement.milestones.find((m) => m.status === "resolved");
  const splits = new Map<number, number>();
  const hasSplits = agreement.milestones.every((m) => {
    if (m.status !== "resolved") return true;
    const receipt = events.find(
      (e) =>
        e.action === "resolved" &&
        e.milestoneIndex === m.index &&
        e.txHash &&
        !e.simulated,
    );
    // Compatibility with the original, fixed 60/40 showcase until its
    // event producer provides the confirmed basis points on each milestone.
    const bps =
      "providerBps" in m
        ? m.providerBps
        : "splitVerified" in fin
          ? undefined
          : (illustrative && agreement.id === "11" && m.index === 1) ||
              receipt?.detail === "Arbiter split 60/40"
            ? 6000
            : undefined;
    if (
      typeof bps !== "number" ||
      !Number.isInteger(bps) ||
      bps < 0 ||
      bps > 10000
    )
      return false;
    splits.set(m.index, bps);
    return true;
  });
  const known =
    hasSplits && (!("splitVerified" in fin) || fin.splitVerified === true);
  const proof = events.find(
    (e) => e.action === "proof" && e.milestoneIndex === 0 && !e.simulated,
  )?.txHash;
  const simulated = events.some((e) => e.simulated);
  const closed = isSettled && fin.heldNum === 0 && vaultPose === "settled";
  const completion =
    closed &&
    !simulated &&
    known &&
    agreement.milestones.length > 0 &&
    agreement.milestones.every((m) =>
      events.some(
        (e) =>
          e.txHash && e.action === m.status && e.milestoneIndex === m.index,
      ),
    );
  // Cues can arrive before a confirmed row (for example during policy reads).
  // Use the newest receipt to gate the effect. Inspectors always pass idle.
  const latest = events[0];
  let cue: VaultMotionCue = "idle";
  if (vaultMotion !== "idle" && !simulated) {
    if (vaultMotion === "run_accept" && !latest) cue = "run_accept";
    else if (completion && vaultMotion === "close_900") cue = "seal";
    else if (!closed && latest?.txHash) cue = eventCue(latest.action);
  }
  const awaitingId = agreement.id === "…";
  // A released M1 must not leave its due ledger open during an M2 timeout.
  const focusMilestone =
    (closed
      ? (resolved ?? agreement.milestones.find((m) => m.status === "refunded"))
      : agreement.milestones.find(
          (m) => !["released", "resolved", "refunded"].includes(m.status),
        )
    )?.index ?? 0;
  const amounts = [
    ["Total funded", fin.fundedNum],
    ["Paid to provider", known ? fin.providerNum : null],
    ["Returned to client", known ? fin.clientNum : null],
    ["In escrow", fin.heldNum],
  ] as const;

  return (
    <div className="workspace" data-terminal={closed}>
      {!simulated && <DemoPermalink id={agreement.id} />}
      <div className="sr-only" aria-live="polite">
        {liveRegion}
      </div>
      <header className="agreement-heading">
        <div>
          <h1>{awaitingId ? "New agreement" : "Agreement #" + agreement.id}</h1>
          {statusPill ?? (
            <span className={closed && !simulated ? "success" : "pending"}>
              {closed && !simulated && <i className="check" />}
              {simulated ? "Simulated · " : ""}
              {awaitingId
                ? vaultMotion === "idle"
                  ? "Ready"
                  : "Preparing…"
                : settled}
            </span>
          )}
        </div>
        {actions && <div className="agreement-actions">{actions}</div>}
      </header>
      <section className="financials panel" aria-label="Settlement totals">
        <VaultScene
          pose={
            closed ? "settled" : vaultPose === "settled" ? "running" : vaultPose
          }
          motionCue={cue}
          active={!closed && !simulated && vaultMotion !== "idle"}
          outcome={completion ? settled : undefined}
          receiptKey={
            agreement.id + "-" + latest?.action + "-" + latest?.txHash
          }
          stage="graphite"
        />
        <dl>
          {amounts.map(([label, n]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd className={String(n).length > 4 ? "long" : ""}>
                {n == null ? "—" : n + " XLM"}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      {!known && <p className="pending">Resolution allocation unavailable</p>}
      {!closed && children}
      <div className="settlement-grid">
        <MilestonesPanel
          key={agreement.id + "-" + closed + "-" + focusMilestone}
          agreement={agreement}
          illustrative={illustrative}
          proofTxHash={proof === proofTxHash ? proof : undefined}
          defaultExpanded={focusMilestone}
          splits={splits}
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
      {contractHeadLabel && <p className="head-label">{contractHeadLabel}</p>}
      {closed && children && <div className="after-settlement">{children}</div>}
    </div>
  );
}
