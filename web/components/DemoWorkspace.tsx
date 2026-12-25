"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createDemoBundle,
  DEMO_KEYS_STORAGE,
  fundDemoAccounts,
  type DemoKeyBundle,
} from "@/lib/stellar/accounts";
import type { EscrowBackend, EscrowRole, PolicyCheck } from "@/lib/stellar/backend";
import { ClaimableBackend } from "@/lib/stellar/claimable";
import { SimulatedBackend } from "@/lib/stellar/simulated-backend";
import {
  createInitialDemoState,
  withAgreementId,
  withMilestoneDueLedgers,
  policyFailMissingProof,
  policyPass,
  appendClaimableFallbackNote,
  recordAccepted,
  recordCreated,
  recordDisputed,
  recordFunded,
  recordProof,
  recordRefunded,
  recordReleased,
  recordResolved,
  type DemoState,
} from "@/lib/demo/simulator";
import {
  proofHashDemo,
  scopeHashDemo,
  SorobanBackend,
  sorobanReachable,
} from "@/lib/stellar/soroban-backend";
import { waitForLedgerPastDue } from "@/lib/stellar/invoke";
import { fetchAgreementFromChain } from "@/lib/stellar/contract-read";
import { contractUrl } from "@/lib/stellar/explorer";
import { fetchTxLedger } from "@/lib/stellar/tx-ledger";
import { CONTRACT_ID } from "@/lib/design/tokens";
import { tryAcquireDemoLock, releaseDemoLock } from "@/lib/demo/execution-lock";
import {
  agreementHasOpenDispute,
  canDispute,
  canFund,
  canRelease,
  canResolve,
  canSubmitProof,
  isTerminal,
  policyForMilestone,
} from "@/lib/demo/milestone-actions";
import { agreementFinancials, allMilestonesTerminal } from "@/lib/demo/escrow-metrics";
import { EscrowWorkspaceLayout } from "@/components/workspace/EscrowWorkspaceLayout";
import { PolicyGatePanel } from "./PolicyGatePanel";
import { RoleSwitcher } from "./RoleSwitcher";
import { FallbackNotice } from "./FallbackNotice";
import type { VaultMotionCue, VaultPose } from "@/components/vault/VaultScene";
import { createRunCoordinator } from "@/lib/demo/run-coordinator";
import { resolveProofTxHash } from "@/lib/demo/proof-link";

type Phase =
  | "idle"
  | "funding"
  | "running"
  | "done"
  | "error"
  | "timeout_running";

type LedgerWatch = {
  fundedLedger?: number;
  dueLedger: number;
  currentLedger?: number;
  refundLedger?: number;
};

export function DemoWorkspace({
  autoRun,
  backendMode,
}: {
  autoRun?: boolean;
  backendMode: "soroban" | "claimable";
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [setupStep, setSetupStep] = useState<string | null>(null);
  const [bundle, setBundle] = useState<DemoKeyBundle | null>(null);
  const [state, setState] = useState<DemoState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [policyByMilestone, setPolicyByMilestone] = useState<Record<number, PolicyCheck | null>>({});
  const [contractHead, setContractHead] = useState<{ head: string; seq: number } | null>(null);
  const [contractHeadPending, setContractHeadPending] = useState(false);
  const [liveMode, setLiveMode] = useState(false);
  const [simulatedMode, setSimulatedMode] = useState(false);
  const [agreementId, setAgreementId] = useState<string | null>(null);
  const [vaultMotion, setVaultMotion] = useState<VaultMotionCue>("idle");
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [policyDemoOpen, setPolicyDemoOpen] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [ledgerWatch, setLedgerWatch] = useState<LedgerWatch | null>(null);
  const runCoordinator = useRef(createRunCoordinator());
  const headReads = useRef(createRunCoordinator());
  const runStartedAt = useRef<number | null>(null);
  const terminalCloseKey = useRef<string | null>(null);
  const autoStarted = useRef(false);

  const role = state?.role ?? "client";
  const activeIndex = state?.activeMilestone ?? 0;
  const scopeHex = useMemo(
    () => Array.from(scopeHashDemo()).map((b) => b.toString(16).padStart(2, "0")).join(""),
    [],
  );

  const beginRunRetire = useCallback(() => {
    const runId = runCoordinator.current.beginRun();
    setAgreementId(null);
    setState(null);
    setLiveAnnouncement("");
    setSetupStep(null);
    setContractHead(null);
    setContractHeadPending(false);
    setVaultMotion("idle");
    setPolicyDemoOpen(false);
    setLedgerWatch(null);
    terminalCloseKey.current = null;
    clearPolicyForContextInner();
    runStartedAt.current = Date.now();
    setElapsedSec(0);
    return runId;
  }, []);

  const clearPolicyForContextInner = () => setPolicyByMilestone({});

  const clearPolicyForContext = useCallback(() => {
    clearPolicyForContextInner();
  }, []);

  const maybeTriggerClose900 = useCallback(
    (runId: number, id: string, terminalTxHash: string | undefined, s: DemoState) => {
      if (!runCoordinator.current.isCurrent(runId)) return;
      const fin = agreementFinancials(s.agreement);
      if (fin.heldNum !== 0 || !allMilestonesTerminal(s.agreement)) return;
      const key = `${id}:${terminalTxHash ?? "local"}`;
      if (terminalCloseKey.current === key) return;
      terminalCloseKey.current = key;
      setVaultMotion("close_900");
    },
    [],
  );

  const resolveBackend = useCallback(
    async (keys: DemoKeyBundle): Promise<EscrowBackend> => {
      if (backendMode === "claimable") return new ClaimableBackend();
      if (await sorobanReachable()) return new SorobanBackend(keys);
      return new SimulatedBackend();
    },
    [backendMode],
  );

  const refreshContractHead = useCallback(async (id: string, forRunId: number): Promise<number | null> => {
    if (!CONTRACT_ID || !runCoordinator.current.isCurrent(forRunId)) return null;
    const read = headReads.current.beginRun();
    const current = () => runCoordinator.current.isCurrent(forRunId) && headReads.current.isCurrent(read);
    setContractHeadPending(true);
    try {
      const view = await fetchAgreementFromChain(CONTRACT_ID, id);
      if (!current()) return null;
      if (view?.auditHead) {
        const seq = view.eventSeq ?? 0;
        setContractHead({ head: view.auditHead, seq });
        return seq;
      }
      setContractHead(null);
      return null;
    } catch {
      if (current()) setContractHead(null);
      return null;
    } finally {
      if (current()) setContractHeadPending(false);
    }
  }, []);

  const catchUpContractHead = useCallback(
    async (id: string, forRunId: number, minSeq: number) => {
      const delaysMs = [0, 2_000, 4_000, 8_000, 12_000];
      for (const wait of delaysMs) {
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        if (!runCoordinator.current.isCurrent(forRunId)) return;
        const seq = await refreshContractHead(id, forRunId);
        if (seq !== null && seq >= minSeq) return;
      }
    },
    [refreshContractHead],
  );

  const syncAgreementView = useCallback(async (s: DemoState, forRunId: number) => {
    if (!runCoordinator.current.isCurrent(forRunId)) return;
    try {
      await fetch("/api/demo/agreement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agreement: s.agreement, events: s.events }),
      });
    } catch {
      /* best-effort */
    }
  }, []);

  const applyState = useCallback(
    async (
      s: DemoState,
      policyUpdate: { milestone: number; policy: PolicyCheck | null } | null,
      forRunId: number,
    ) => {
      if (!runCoordinator.current.isCurrent(forRunId)) return;
      if (s.liveChain && s.agreementId) {
        // Retire in-flight reads as soon as a newer receipt reaches the screen.
        headReads.current.beginRun();
        setContractHead(null);
        setContractHeadPending(true);
      }
      setState(s);
      if (policyUpdate) {
        setPolicyByMilestone((prev) => ({ ...prev, [policyUpdate.milestone]: policyUpdate.policy }));
      }
      await syncAgreementView(s, forRunId);
      if (s.liveChain && s.agreementId && !allMilestonesTerminal(s.agreement)) void refreshContractHead(s.agreementId, forRunId);
    },
    [refreshContractHead, syncAgreementView],
  );

  const runMainScript = useCallback(
    async (keys: DemoKeyBundle, backend: EscrowBackend, runId: number) => {
      const onLive = backend.name === "soroban";
      setLiveMode(onLive);
      setSimulatedMode(backend.name === "simulated");
      clearPolicyForContext();
      setVaultMotion("run_accept");
      let s = createInitialDemoState(keys);
      s.liveChain = onLive;

      setSetupStep("Creating agreement…");
      const created = await backend.createDemoAgreement({
        provider: keys.provider,
        client: keys.client,
        agent: keys.agent,
        arbiter: keys.arbiter,
        scopeHash: scopeHex,
        amounts: ["10", "5"],
        dueLedgers: [],
        dueProfile: "standard",
      });
      if (!runCoordinator.current.isCurrent(runId)) return;
      setAgreementId(created.agreementId);
      s = withAgreementId(s, created.agreementId);
      if (created.dueLedgers) s = withMilestoneDueLedgers(s, created.dueLedgers);
      s = await recordCreated(s, created.txHash);
      await applyState(s, null, runId);
      setSetupStep("Accepting scope…");
      const acc = await backend.acceptAgreement(created.agreementId, keys.client, scopeHex);
      if (!runCoordinator.current.isCurrent(runId)) return;
      s = await recordAccepted(s, acc.txHash);
      await applyState(s, null, runId);

      setSetupStep("Funding milestone 1…");
      const f1 = await backend.fundMilestone(created.agreementId, 0);
      if (!runCoordinator.current.isCurrent(runId)) return;
      s = await recordFunded(s, 0, f1.txHash);
      setVaultMotion("fund_pulse");
      await applyState(s, null, runId);

      const proof = Array.from(proofHashDemo(1))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      setSetupStep("Submitting proof…");
      const pr = await backend.submitProof(created.agreementId, 0, proof);
      if (!runCoordinator.current.isCurrent(runId)) return;
      s = await recordProof(s, 0, pr.txHash);
      setVaultMotion("proof_orbit");
      const pol = onLive ? await backend.checkPolicy(created.agreementId, 0) : policyPass();
      await applyState(s, { milestone: 0, policy: pol }, runId);

      setSetupStep("Releasing milestone 1…");
      const rel = await backend.releaseMilestone(created.agreementId, 0);
      if (!runCoordinator.current.isCurrent(runId)) return;
      s = await recordReleased(s, 0, rel.txHash);
      await applyState(s, { milestone: 0, policy: null }, runId);

      setSetupStep("Funding milestone 2…");
      const f2 = await backend.fundMilestone(created.agreementId, 1);
      if (!runCoordinator.current.isCurrent(runId)) return;
      s = await recordFunded(s, 1, f2.txHash);
      await applyState(s, null, runId);

      if (backend.name === "claimable") {
        s = appendClaimableFallbackNote(s);
        await applyState(s, null, runId);
        setPhase("done");
        setSetupStep(null);
        return;
      }

      setSetupStep("Opening dispute…");
      const disp = await backend.openDispute(created.agreementId, 1, proof);
      if (!runCoordinator.current.isCurrent(runId)) return;
      s = await recordDisputed(s, 1, disp.txHash);
      await applyState(s, { milestone: 1, policy: null }, runId);

      setSetupStep("Resolving dispute…");
      const res = await backend.resolveDispute(created.agreementId, 1, 6000);
      if (!runCoordinator.current.isCurrent(runId)) return;
      s = await recordResolved(s, 1, res.txHash, 6000);
      const fin = agreementFinancials(s.agreement);
      if (onLive && fin.heldNum === 0 && allMilestonesTerminal(s.agreement)) {
        setLiveAnnouncement(
          `Settled. Paid ${fin.providerNum} XLM to provider and ${fin.clientNum} XLM returned to client.`,
        );
        maybeTriggerClose900(runId, created.agreementId, res.txHash, s);
      }
      await applyState(s, { milestone: 1, policy: null }, runId);
      const confirmed = s.events.filter((e) => e.txHash && !e.simulated).length;
      if (onLive) await catchUpContractHead(created.agreementId, runId, confirmed);
      setPhase("done");
      setSetupStep(null);
    },
    [applyState, catchUpContractHead, clearPolicyForContext, maybeTriggerClose900, scopeHex],
  );

  const runTimeoutRefund = useCallback(
    async (keys: DemoKeyBundle) => {
      if (!tryAcquireDemoLock()) return;
      const runId = beginRunRetire();
      setPhase("timeout_running");
      setSetupStep("Preparing timeout agreement…");
      setError(null);
      setVaultMotion("run_accept");
      try {
        const backend = await resolveBackend(keys);
        const idx = 1;
        if (backend.name !== "soroban") {
          setError("Timeout refund requires live Soroban testnet.");
          setSetupStep(null);
          setPhase("error");
          return;
        }
        setLiveMode(true);
        setSetupStep("Creating timeout agreement…");
        const created = await backend.createDemoAgreement({
          provider: keys.provider,
          client: keys.client,
          agent: keys.agent,
          arbiter: keys.arbiter,
          scopeHash: scopeHex,
          amounts: ["10", "5"],
          dueLedgers: [],
          dueProfile: "timeout",
        });
        if (!runCoordinator.current.isCurrent(runId)) return;
        setAgreementId(created.agreementId);
        let s = withAgreementId(createInitialDemoState(keys), created.agreementId);
        s.liveChain = true;
        if (created.dueLedgers) s = withMilestoneDueLedgers(s, created.dueLedgers);
        s = await recordCreated(s, created.txHash);
        await applyState(s, null, runId);

        setSetupStep("Accepting scope…");
        const acc = await backend.acceptAgreement(created.agreementId, keys.client, scopeHex);
        if (!runCoordinator.current.isCurrent(runId)) return;
        s = await recordAccepted(s, acc.txHash);
        await applyState(s, null, runId);

        setSetupStep("Funding milestone 1…");
        const f0 = await backend.fundMilestone(created.agreementId, 0);
        if (!runCoordinator.current.isCurrent(runId)) return;
        s = await recordFunded(s, 0, f0.txHash);
        await applyState(s, null, runId);

        const proofM0 = Array.from(proofHashDemo(1))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
        setSetupStep("Submitting proof…");
        const pr0 = await backend.submitProof(created.agreementId, 0, proofM0);
        if (!runCoordinator.current.isCurrent(runId)) return;
        s = await recordProof(s, 0, pr0.txHash);
        await applyState(s, null, runId);

        setSetupStep("Releasing milestone 1…");
        const rel0 = await backend.releaseMilestone(created.agreementId, 0);
        if (!runCoordinator.current.isCurrent(runId)) return;
        s = await recordReleased(s, 0, rel0.txHash);
        await applyState(s, null, runId);

        setSetupStep("Funding milestone 2…");
        const f1 = await backend.fundMilestone(created.agreementId, idx);
        if (!runCoordinator.current.isCurrent(runId)) return;
        s = await recordFunded(s, idx, f1.txHash);
        await applyState(s, null, runId);

        const due = created.dueLedgers?.[idx] ?? s.agreement.milestones[idx]!.dueLedger;
        const fundedLedger = f1.txHash ? await fetchTxLedger(f1.txHash) : undefined;
        setLedgerWatch({ fundedLedger, dueLedger: due });
        setSetupStep(`Waiting for ledger past due (${due})…`);
        await waitForLedgerPastDue(due, 600_000, (currentLedger) => {
          if (!runCoordinator.current.isCurrent(runId)) return false;
          setLedgerWatch({ fundedLedger, dueLedger: due, currentLedger });
          return true;
        });
        if (!runCoordinator.current.isCurrent(runId)) return;

        setSetupStep("Refunding milestone 2…");
        const ref = await backend.refundMilestone(created.agreementId, idx);
        if (!runCoordinator.current.isCurrent(runId)) return;
        s = await recordRefunded(s, idx, ref.txHash);
        const refundLedger = ref.txHash ? await fetchTxLedger(ref.txHash) : undefined;
        setLedgerWatch((prev) => (prev ? { ...prev, refundLedger } : null));
        const fin = agreementFinancials(s.agreement);
        setLiveAnnouncement(`Refunded. ${fin.clientNum} XLM returned to client.`);
        maybeTriggerClose900(runId, created.agreementId, ref.txHash, s);
        await applyState(s, null, runId);
        const confirmed = s.events.filter((e) => e.txHash && !e.simulated).length;
        await catchUpContractHead(created.agreementId, runId, confirmed);
        setPhase("done");
        setSetupStep(null);
      } catch (e) {
        setSetupStep(null);
        setPhase("error");
        setError(e instanceof Error ? e.message : "Timeout refund failed");
      } finally {
        releaseDemoLock();
      }
    },
    [applyState, beginRunRetire, catchUpContractHead, maybeTriggerClose900, resolveBackend, scopeHex],
  );

  const launch = useCallback(async () => {
    if (!tryAcquireDemoLock()) return;
    const runId = beginRunRetire();
    setError(null);
    setPhase("funding");
    setSetupStep("Setting up four Testnet accounts");
    setVaultMotion("run_accept");
    try {
      const b = createDemoBundle();
      sessionStorage.setItem(DEMO_KEYS_STORAGE, JSON.stringify(b));
      await fundDemoAccounts(b);
      if (!runCoordinator.current.isCurrent(runId)) return;
      setBundle(b);
      setPhase("running");
      const backend = await resolveBackend(b);
      await runMainScript(b, backend, runId);
    } catch (e) {
      setSetupStep(null);
      setPhase("error");
      setError(e instanceof Error ? e.message : "Demo failed");
    } finally {
      releaseDemoLock();
    }
  }, [beginRunRetire, resolveBackend, runMainScript]);

  useEffect(() => {
    if (autoRun && phase === "idle" && !autoStarted.current) {
      autoStarted.current = true;
      void launch();
    }
  }, [autoRun, launch, phase]);

  useEffect(() => {
    const active =
      phase === "running" || phase === "timeout_running" || phase === "funding" || phase === "done";
    if (!active || runStartedAt.current === null) return;
    const tick = () => {
      setElapsedSec(Math.floor((Date.now() - runStartedAt.current!) / 1000));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const activeMilestone = state?.agreement.milestones[activeIndex];
  const policy = policyForMilestone(policyByMilestone, activeIndex);
  const disputedBlocking = state ? agreementHasOpenDispute(state.agreement) : false;
  const busy =
    phase === "running" || phase === "funding" || phase === "timeout_running" || policyDemoOpen;
  const writesDisabled = busy || policyDemoOpen;

  const runManualFund = useCallback(async () => {
    if (!bundle || !state || !canFund(role, activeMilestone?.status ?? "created", writesDisabled)) return;
    const runId = runCoordinator.current.current();
    const backend = await resolveBackend(bundle);
    const id = agreementId ?? state.agreementId;
    let s = state;
    const m = s.agreement.milestones[activeIndex]!;
    setSetupStep(m.status === "created" ? "Accepting scope…" : "Funding milestone…");
    if (m.status === "created") {
      const acc = await backend.acceptAgreement(id, bundle.client, scopeHex);
      if (!runCoordinator.current.isCurrent(runId)) return;
      s = await recordAccepted(s, acc.txHash);
      await applyState(s, null, runId);
    }
    const f = await backend.fundMilestone(id, activeIndex);
    if (!runCoordinator.current.isCurrent(runId)) return;
    s = await recordFunded(s, activeIndex, f.txHash);
    setSetupStep(null);
    await applyState(s, null, runId);
  }, [
    activeIndex,
    activeMilestone?.status,
    agreementId,
    applyState,
    bundle,
    resolveBackend,
    role,
    scopeHex,
    state,
    writesDisabled,
  ]);

  const runManualProof = useCallback(async () => {
    if (!bundle || !state || !canSubmitProof(role, activeMilestone?.status ?? "created", writesDisabled))
      return;
    const runId = runCoordinator.current.current();
    setSetupStep("Submitting proof…");
    const backend = await resolveBackend(bundle);
    const id = agreementId ?? state.agreementId;
    const proof = Array.from(proofHashDemo(activeIndex + 1))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const pr = await backend.submitProof(id, activeIndex, proof);
    if (!runCoordinator.current.isCurrent(runId)) return;
    const s = await recordProof(state, activeIndex, pr.txHash);
    const pol = liveMode ? await backend.checkPolicy(id, activeIndex) : policyPass();
    setSetupStep(null);
    await applyState(s, { milestone: activeIndex, policy: pol }, runId);
  }, [
    activeIndex,
    activeMilestone?.status,
    agreementId,
    applyState,
    bundle,
    liveMode,
    resolveBackend,
    role,
    state,
    writesDisabled,
  ]);

  const runManualRelease = useCallback(async () => {
    if (
      !bundle ||
      !state ||
      !canRelease(role, activeMilestone?.status ?? "created", policy, writesDisabled, disputedBlocking)
    )
      return;
    const runId = runCoordinator.current.current();
    setSetupStep("Releasing milestone…");
    const backend = await resolveBackend(bundle);
    const id = agreementId ?? state.agreementId;
    const rel = await backend.releaseMilestone(id, activeIndex);
    if (!runCoordinator.current.isCurrent(runId)) return;
    const s = await recordReleased(state, activeIndex, rel.txHash);
    setSetupStep(null);
    await applyState(s, { milestone: activeIndex, policy: null }, runId);
  }, [
    activeIndex,
    activeMilestone?.status,
    agreementId,
    applyState,
    bundle,
    disputedBlocking,
    policy,
    resolveBackend,
    role,
    state,
    writesDisabled,
  ]);

  const runManualDispute = useCallback(async () => {
    if (!bundle || !state || !canDispute(role, activeMilestone?.status ?? "created", writesDisabled)) return;
    const runId = runCoordinator.current.current();
    setSetupStep("Opening dispute…");
    const backend = await resolveBackend(bundle);
    const id = agreementId ?? state.agreementId;
    const proof = Array.from(proofHashDemo(activeIndex + 1))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const disp = await backend.openDispute(id, activeIndex, proof);
    if (!runCoordinator.current.isCurrent(runId)) return;
    const s = await recordDisputed(state, activeIndex, disp.txHash);
    setSetupStep(null);
    await applyState(s, { milestone: activeIndex, policy: null }, runId);
  }, [
    activeIndex,
    activeMilestone?.status,
    agreementId,
    applyState,
    bundle,
    resolveBackend,
    role,
    state,
    writesDisabled,
  ]);

  const runManualResolve = useCallback(async () => {
    if (!bundle || !state || !canResolve(role, activeMilestone?.status ?? "created", writesDisabled)) return;
    const runId = runCoordinator.current.current();
    setSetupStep("Resolving dispute…");
    const backend = await resolveBackend(bundle);
    const id = agreementId ?? state.agreementId;
    const res = await backend.resolveDispute(id, activeIndex, 6000);
    if (!runCoordinator.current.isCurrent(runId)) return;
    const s = await recordResolved(state, activeIndex, res.txHash, 6000);
    setSetupStep(null);
    await applyState(s, { milestone: activeIndex, policy: null }, runId);
  }, [
    activeIndex,
    activeMilestone?.status,
    agreementId,
    applyState,
    bundle,
    resolveBackend,
    role,
    state,
    writesDisabled,
  ]);

  const vaultPose: VaultPose = useMemo(() => {
    if (!state) return "exploded";
    if (phase === "done" && allMilestonesTerminal(state.agreement)) return "settled";
    if (phase === "running" || phase === "timeout_running") return "running";
    return "exploded";
  }, [phase, state]);

  const confirmedCount = state?.events.filter((e) => e.txHash && !e.simulated).length ?? 0;

  const contractHeadLabel = liveMode
    ? contractHead && contractHead.seq === confirmedCount
      ? `Contract head read · ${contractHead.seq} events · ${contractHead.head.slice(0, 8)}…`
      : contractHeadPending || (contractHead && busy)
        ? "Reading contract head…"
        : "Contract head unavailable for these receipts"
    : simulatedMode
      ? "Local log only — simulated backend"
      : undefined;

  const proofTx =
    state && agreementId
      ? resolveProofTxHash({ contractId: CONTRACT_ID, agreementId, events: state.events })
      : undefined;

  if (!state) {
    return (
      <div className="min-w-0 space-y-6">
        {backendMode === "claimable" && <FallbackNotice />}
        <EscrowWorkspaceLayout
          agreement={{
            id: "…",
            provider: "",
            client: "",
            agent: "",
            arbiter: "",
            milestones: [
              { index: 0, amount: "10", status: "created", dueLedger: 0 },
              { index: 1, amount: "5", status: "created", dueLedger: 0 },
            ],
          }}
          events={[]}
          vaultPose="exploded"
          vaultMotion={vaultMotion}
          actions={
            <button
              type="button"
              disabled={busy}
              onClick={() => void launch()}
              className="min-h-11 rounded-lg bg-cta-red px-5 py-2.5 text-[15px] font-semibold text-white disabled:opacity-50"
            >
              {busy ? setupStep ?? "Setting up…" : "Run Testnet demo"}
            </button>
          }
        >
          <div className="rounded-xl border border-line bg-graphite/40 p-4 text-[14px] text-secondary">
            {busy && (
              <p role="status" className="text-amber">
                {setupStep ?? "Setting up four Testnet accounts"}
                {runStartedAt.current !== null ? ` · ${elapsedSec}s` : ""}
              </p>
            )}
            {phase === "idle" && <p>Launch a fresh standard agreement or use Run Testnet demo from the header.</p>}
            {error && (
              <p role="alert" className="text-soft-red">
                {error}
              </p>
            )}
          </div>
        </EscrowWorkspaceLayout>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      {backendMode === "claimable" && <FallbackNotice />}
      {agreementId && (
        <span data-testid="agreement-id" className="sr-only">
          {agreementId}
        </span>
      )}
      {ledgerWatch && (
        <div
          className="rounded-lg border border-line bg-ink/80 px-3 py-2 font-mono text-[12px] text-secondary"
          data-testid="timeout-ledger-watch"
        >
          Due ledger {ledgerWatch.dueLedger}
          {ledgerWatch.fundedLedger !== undefined && ` · Funded at ${ledgerWatch.fundedLedger}`}
          {ledgerWatch.currentLedger !== undefined && ` · Current ${ledgerWatch.currentLedger}`}
          {ledgerWatch.refundLedger !== undefined && ` · Refund at ${ledgerWatch.refundLedger}`}
          {ledgerWatch.fundedLedger !== undefined &&
            ledgerWatch.refundLedger !== undefined &&
            !(
              ledgerWatch.fundedLedger < ledgerWatch.dueLedger &&
              ledgerWatch.dueLedger < ledgerWatch.refundLedger
            ) && (
              <span className="text-soft-red"> · Ledger ordering mismatch — funding deadline may have been missed</span>
            )}
        </div>
      )}
      <EscrowWorkspaceLayout
        agreement={state.agreement}
        events={state.events}
        vaultPose={vaultPose}
        vaultMotion={vaultMotion}
        confirmedOnChainCount={confirmedCount}
        contractHeadLabel={contractHeadLabel}
        liveRegion={liveAnnouncement}
        proofTxHash={proofTx}
        actions={
          <>
            <a
              href={contractUrl(CONTRACT_ID)}
              target="_blank"
              rel="noreferrer"
              className="min-h-11 rounded-lg border border-line px-4 py-2 text-[14px] font-semibold text-white"
            >
              View contract ↗
            </a>
            <button
              type="button"
              disabled={busy}
              onClick={() => void launch()}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-cta-red px-4 py-2 text-[14px] font-semibold text-white disabled:opacity-50"
            >
              ▶ Run new demo
            </button>
          </>
        }
      >
        <section className="space-y-3 rounded-xl border border-line bg-graphite/30 p-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <RoleSwitcher
              value={role}
              onChange={(r: EscrowRole) => {
                if (!state || policyDemoOpen) return;
                clearPolicyForContext();
                setState({ ...state, role: r, activeMilestone: r === "agent" ? 0 : state.activeMilestone });
              }}
            />
            <select
              className="min-h-11 rounded-lg border border-line bg-ink px-3 text-[14px] disabled:opacity-50"
              value={activeIndex}
              disabled={policyDemoOpen}
              aria-label="Active milestone"
              onChange={(e) => {
                const idx = Number(e.target.value);
                clearPolicyForContext();
                setState({ ...state, activeMilestone: idx });
              }}
            >
              {state.agreement.milestones.map((m) => (
                <option key={m.index} value={m.index}>
                  M{m.index + 1} · {m.status}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            {(setupStep || phase === "running" || phase === "timeout_running") && (
              <p role="status" className="text-[13px] text-amber">
                {setupStep ?? "Running Testnet flow…"} · {elapsedSec}s
              </p>
            )}
            {phase === "done" && !setupStep && (
              <p role="status" className="text-[13px] text-mint">
                Demo complete — {confirmedCount} Testnet receipts confirmed
                {liveMode ? "" : " (simulated rows labeled separately)"}.
              </p>
            )}
            {!policyDemoOpen && policy && activeMilestone && !isTerminal(activeMilestone.status) && (
              <PolicyGatePanel policy={policy} />
            )}
            {!policyDemoOpen && activeMilestone && isTerminal(activeMilestone.status) && (
              <p className="text-[13px] text-secondary">Terminal milestone — receipts and evidence only.</p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!bundle || busy}
                onClick={() => setPolicyDemoOpen(true)}
                className="rounded-lg border border-line px-3 py-2 text-[13px] disabled:opacity-40"
              >
                Simulated missing-proof example
              </button>
              {!policyDemoOpen && canFund(role, activeMilestone?.status ?? "created", writesDisabled) && (
                <button
                  type="button"
                  className="rounded-lg border border-line px-3 py-2 text-[13px]"
                  onClick={() => void runManualFund()}
                >
                  Fund milestone
                </button>
              )}
              {!policyDemoOpen && canSubmitProof(role, activeMilestone?.status ?? "created", writesDisabled) && (
                <button
                  type="button"
                  className="rounded-lg border border-line px-3 py-2 text-[13px]"
                  onClick={() => void runManualProof()}
                >
                  Submit sample proof hash
                </button>
              )}
              {!policyDemoOpen &&
                canRelease(role, activeMilestone?.status ?? "created", policy, writesDisabled, disputedBlocking) && (
                  <button
                    type="button"
                    className="rounded-lg border border-line px-3 py-2 text-[13px]"
                    onClick={() => void runManualRelease()}
                  >
                    Release (policy)
                  </button>
                )}
              {!policyDemoOpen && canDispute(role, activeMilestone?.status ?? "created", writesDisabled) && (
                <button
                  type="button"
                  className="rounded-lg border border-line px-3 py-2 text-[13px]"
                  onClick={() => void runManualDispute()}
                >
                  Open dispute
                </button>
              )}
              {!policyDemoOpen && canResolve(role, activeMilestone?.status ?? "created", writesDisabled) && (
                <button
                  type="button"
                  className="rounded-lg border border-line px-3 py-2 text-[13px]"
                  onClick={() => void runManualResolve()}
                >
                  Arbiter split
                </button>
              )}
              <button
                type="button"
                disabled={!bundle || busy}
                onClick={() => bundle && void runTimeoutRefund(bundle)}
                className="rounded-lg border border-line px-3 py-2 text-[13px] disabled:opacity-40"
              >
                Show timeout refund once
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="text-[13px] text-soft-red">
              {error}
            </p>
          )}
          {agreementId && (
            <p className="font-mono text-[12px] text-secondary break-all">
              Permalink{" "}
              <Link href={`/escrow/${agreementId}`} className="text-mint underline">
                /escrow/{agreementId}
              </Link>
            </p>
          )}
        </section>
      </EscrowWorkspaceLayout>
      {policyDemoOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="policy-demo-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div className="max-w-md space-y-3 rounded-xl border border-line bg-graphite p-5 shadow-xl">
            <h2 id="policy-demo-title" className="text-[15px] font-semibold text-soft-red">
              Simulated missing-proof example (code 9)
            </h2>
            <p className="text-[13px] text-secondary">
              Illustrative policy gate only — not a failed on-chain transaction. Live agreement state is unchanged;
              sample proof input is not verified work quality.
            </p>
            <PolicyGatePanel policy={policyFailMissingProof()} />
            <button
              type="button"
              className="min-h-11 w-full rounded-lg border border-line px-4 font-semibold"
              onClick={() => setPolicyDemoOpen(false)}
            >
              Back to live receipts
            </button>
          </div>
        </div>
      )}
    </div>
  );
}