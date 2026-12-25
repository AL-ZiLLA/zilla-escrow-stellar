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
  setMilestoneStatus,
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

type Phase =
  | "idle"
  | "funding"
  | "running"
  | "done"
  | "error"
  | "policy_demo"
  | "timeout_running";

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
  const policySnapshot = useRef<{ state: DemoState; events: DemoState["events"] } | null>(null);
  const runStartedAt = useRef<number | null>(null);
  const autoStarted = useRef(false);

  const role = state?.role ?? "client";
  const activeIndex = state?.activeMilestone ?? 0;
  const scopeHex = useMemo(
    () => Array.from(scopeHashDemo()).map((b) => b.toString(16).padStart(2, "0")).join(""),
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

  const refreshContractHead = useCallback(async (id: string) => {
    if (!CONTRACT_ID) return;
    setContractHeadPending(true);
    try {
      const view = await fetchAgreementFromChain(CONTRACT_ID, id);
      if (view?.auditHead) {
        setContractHead({ head: view.auditHead, seq: view.eventSeq ?? 0 });
      }
    } catch {
      setContractHead(null);
    } finally {
      setContractHeadPending(false);
    }
  }, []);

  const syncAgreementView = useCallback(async (s: DemoState) => {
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
    async (s: DemoState, policyUpdate: { milestone: number; policy: PolicyCheck | null } | null) => {
      setState(s);
      if (policyUpdate) {
        setPolicyByMilestone((prev) => ({ ...prev, [policyUpdate.milestone]: policyUpdate.policy }));
      }
      await syncAgreementView(s);
      if (s.liveChain && s.agreementId) void refreshContractHead(s.agreementId);
    },
    [refreshContractHead, syncAgreementView],
  );

  const clearPolicyForContext = useCallback(() => {
    setPolicyByMilestone({});
  }, []);

  const runMainScript = useCallback(
    async (keys: DemoKeyBundle, backend: EscrowBackend) => {
      const onLive = backend.name === "soroban";
      setLiveMode(onLive);
      setSimulatedMode(backend.name === "simulated");
      clearPolicyForContext();
      setVaultMotion("run_accept");
      let s = createInitialDemoState(keys);
      s.liveChain = onLive;

      setSetupStep("Agreement created");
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
      setAgreementId(created.agreementId);
      s = withAgreementId(s, created.agreementId);
      if (created.dueLedgers) s = withMilestoneDueLedgers(s, created.dueLedgers);
      s = await recordCreated(s, created.txHash);
      await applyState(s, null);

      setSetupStep("Scope accepted");
      const acc = await backend.acceptAgreement(created.agreementId, keys.client, scopeHex);
      s = await recordAccepted(s, acc.txHash);
      await applyState(s, null);

      setSetupStep("Milestone 1 funded");
      const f1 = await backend.fundMilestone(created.agreementId, 0);
      s = await recordFunded(s, 0, f1.txHash);
      setVaultMotion("fund_pulse");
      await applyState(s, null);

      const proof = Array.from(proofHashDemo(1))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      setSetupStep("Proof submitted");
      const pr = await backend.submitProof(created.agreementId, 0, proof);
      s = await recordProof(s, 0, pr.txHash);
      setVaultMotion("proof_orbit");
      const pol = onLive ? await backend.checkPolicy(created.agreementId, 0) : policyPass();
      await applyState(s, { milestone: 0, policy: pol });

      setSetupStep("Milestone 1 released");
      const rel = await backend.releaseMilestone(created.agreementId, 0);
      s = await recordReleased(s, 0, rel.txHash);
      await applyState(s, { milestone: 0, policy: null });

      setSetupStep("Milestone 2 funded");
      const f2 = await backend.fundMilestone(created.agreementId, 1);
      s = await recordFunded(s, 1, f2.txHash);
      await applyState(s, null);

      if (backend.name === "claimable") {
        s = appendClaimableFallbackNote(s);
        await applyState(s, null);
        setPhase("done");
        return;
      }

      setSetupStep("Dispute opened");
      const disp = await backend.openDispute(created.agreementId, 1, proof);
      s = await recordDisputed(s, 1, disp.txHash);
      await applyState(s, { milestone: 1, policy: null });

      setSetupStep("Dispute resolved");
      const res = await backend.resolveDispute(created.agreementId, 1, 6000);
      s = await recordResolved(s, 1, res.txHash);
      const fin = agreementFinancials(s.agreement);
      if (onLive && fin.heldNum === 0 && allMilestonesTerminal(s.agreement)) {
        setLiveAnnouncement(
          `Settled. Paid ${fin.providerNum} XLM to provider and ${fin.clientNum} XLM returned to client.`,
        );
        setVaultMotion("close_900");
      }
      await applyState(s, { milestone: 1, policy: null });
      setPhase("done");
      setSetupStep(null);
    },
    [applyState, clearPolicyForContext, scopeHex],
  );

  const runTimeoutRefund = useCallback(
    async (keys: DemoKeyBundle) => {
      if (!tryAcquireDemoLock()) return;
      setPhase("timeout_running");
      setError(null);
      clearPolicyForContext();
      policySnapshot.current = null;
      try {
        const backend = await resolveBackend(keys);
        const idx = 1;
        if (backend.name !== "soroban") {
          setError("Timeout refund requires live Soroban testnet.");
          setPhase("error");
          return;
        }
        setSetupStep("Creating timeout agreement");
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
        setAgreementId(created.agreementId);
        let s = withAgreementId(createInitialDemoState(keys), created.agreementId);
        s.liveChain = true;
        setLiveMode(true);
        if (created.dueLedgers) s = withMilestoneDueLedgers(s, created.dueLedgers);
        s = await recordCreated(s, created.txHash);
        const acc = await backend.acceptAgreement(created.agreementId, keys.client, scopeHex);
        s = await recordAccepted(s, acc.txHash);
        const f0 = await backend.fundMilestone(created.agreementId, 0);
        s = await recordFunded(s, 0, f0.txHash);
        const proofM0 = Array.from(proofHashDemo(1))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
        const pr0 = await backend.submitProof(created.agreementId, 0, proofM0);
        s = await recordProof(s, 0, pr0.txHash);
        const rel0 = await backend.releaseMilestone(created.agreementId, 0);
        s = await recordReleased(s, 0, rel0.txHash);
        setSetupStep("Milestone 2 funded (before due ledger)");
        const f1 = await backend.fundMilestone(created.agreementId, idx);
        s = await recordFunded(s, idx, f1.txHash);
        await applyState(s, null);
        const due = created.dueLedgers?.[idx] ?? s.agreement.milestones[idx]!.dueLedger;
        setSetupStep(`Waiting for ledger past due (${due})`);
        await waitForLedgerPastDue(due, 600_000);
        const ref = await backend.refundMilestone(created.agreementId, idx);
        s = await recordRefunded(s, idx, ref.txHash);
        const fin = agreementFinancials(s.agreement);
        setLiveAnnouncement(`Refunded. ${fin.clientNum} XLM returned to client.`);
        setVaultMotion("close_900");
        await applyState(s, null);
        setPhase("done");
        setSetupStep(null);
      } catch (e) {
        setPhase("error");
        setError(e instanceof Error ? e.message : "Timeout refund failed");
      } finally {
        releaseDemoLock();
      }
    },
    [applyState, clearPolicyForContext, resolveBackend, scopeHex],
  );

  const enterPolicyFailDemo = useCallback(() => {
    if (!state || !bundle) return;
    policySnapshot.current = { state, events: state.events };
    clearPolicyForContext();
    let s = setMilestoneStatus(state, 1, "funded");
    s = { ...s, activeMilestone: 1 };
    const pol = policyFailMissingProof();
    setState(s);
    setPolicyByMilestone({ 1: pol });
    setPhase("policy_demo");
  }, [bundle, clearPolicyForContext, state]);

  const exitPolicyFailDemo = useCallback(() => {
    const snap = policySnapshot.current;
    if (snap) {
      setState(snap.state);
      setPolicyByMilestone({});
      setPhase("done");
    } else {
      setPhase(state ? "done" : "idle");
    }
    policySnapshot.current = null;
  }, [state]);

  const launch = useCallback(async () => {
    if (!tryAcquireDemoLock()) return;
    setError(null);
    setPhase("funding");
    setSetupStep("Setting up four Testnet accounts");
    runStartedAt.current = Date.now();
    clearPolicyForContext();
    policySnapshot.current = null;
    setContractHead(null);
    setVaultMotion("run_accept");
    try {
      const b = createDemoBundle();
      sessionStorage.setItem(DEMO_KEYS_STORAGE, JSON.stringify(b));
      await fundDemoAccounts(b);
      setBundle(b);
      setPhase("running");
      const backend = await resolveBackend(b);
      await runMainScript(b, backend);
    } catch (e) {
      setPhase("error");
      setError(e instanceof Error ? e.message : "Demo failed");
    } finally {
      releaseDemoLock();
    }
  }, [clearPolicyForContext, resolveBackend, runMainScript]);

  useEffect(() => {
    if (autoRun && phase === "idle" && !autoStarted.current) {
      autoStarted.current = true;
      void launch();
    }
  }, [autoRun, launch, phase]);

  const activeMilestone = state?.agreement.milestones[activeIndex];
  const policy = policyForMilestone(policyByMilestone, activeIndex);
  const disputedBlocking = state ? agreementHasOpenDispute(state.agreement) : false;
  const busy = phase === "running" || phase === "funding" || phase === "timeout_running";

  const runManualFund = useCallback(async () => {
    if (!bundle || !state || !canFund(role, activeMilestone?.status ?? "created", busy)) return;
    const backend = await resolveBackend(bundle);
    const id = agreementId ?? state.agreementId;
    let s = state;
    const m = s.agreement.milestones[activeIndex]!;
    if (m.status === "created") {
      const acc = await backend.acceptAgreement(id, bundle.client, scopeHex);
      s = await recordAccepted(s, acc.txHash);
    }
    const f = await backend.fundMilestone(id, activeIndex);
    s = await recordFunded(s, activeIndex, f.txHash);
    await applyState(s, null);
  }, [activeIndex, activeMilestone?.status, agreementId, applyState, bundle, busy, resolveBackend, role, scopeHex, state]);

  const runManualProof = useCallback(async () => {
    if (!bundle || !state || !canSubmitProof(role, activeMilestone?.status ?? "created", busy)) return;
    const backend = await resolveBackend(bundle);
    const id = agreementId ?? state.agreementId;
    const proof = Array.from(proofHashDemo(activeIndex + 1))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const pr = await backend.submitProof(id, activeIndex, proof);
    const s = await recordProof(state, activeIndex, pr.txHash);
    const pol = liveMode ? await backend.checkPolicy(id, activeIndex) : policyPass();
    await applyState(s, { milestone: activeIndex, policy: pol });
  }, [activeIndex, activeMilestone?.status, agreementId, applyState, bundle, busy, liveMode, resolveBackend, role, state]);

  const runManualRelease = useCallback(async () => {
    if (!bundle || !state || !canRelease(role, activeMilestone?.status ?? "created", policy, busy, disputedBlocking)) return;
    const backend = await resolveBackend(bundle);
    const id = agreementId ?? state.agreementId;
    const rel = await backend.releaseMilestone(id, activeIndex);
    const s = await recordReleased(state, activeIndex, rel.txHash);
    await applyState(s, { milestone: activeIndex, policy: null });
  }, [activeIndex, activeMilestone?.status, agreementId, applyState, bundle, busy, disputedBlocking, policy, resolveBackend, role, state]);

  const runManualDispute = useCallback(async () => {
    if (!bundle || !state || !canDispute(role, activeMilestone?.status ?? "created", busy)) return;
    const backend = await resolveBackend(bundle);
    const id = agreementId ?? state.agreementId;
    const proof = Array.from(proofHashDemo(activeIndex + 1))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const disp = await backend.openDispute(id, activeIndex, proof);
    const s = await recordDisputed(state, activeIndex, disp.txHash);
    await applyState(s, { milestone: activeIndex, policy: null });
  }, [activeIndex, activeMilestone?.status, agreementId, applyState, bundle, busy, resolveBackend, role, state]);

  const runManualResolve = useCallback(async () => {
    if (!bundle || !state || !canResolve(role, activeMilestone?.status ?? "created", busy)) return;
    const backend = await resolveBackend(bundle);
    const id = agreementId ?? state.agreementId;
    const res = await backend.resolveDispute(id, activeIndex, 6000);
    const s = await recordResolved(state, activeIndex, res.txHash);
    await applyState(s, { milestone: activeIndex, policy: null });
  }, [activeIndex, activeMilestone?.status, agreementId, applyState, bundle, busy, resolveBackend, role, state]);

  const vaultPose: VaultPose = useMemo(() => {
    if (!state) return "exploded";
    if (phase === "done" && allMilestonesTerminal(state.agreement)) return "settled";
    if (phase === "running" || phase === "timeout_running") return "running";
    return "exploded";
  }, [phase, state]);

  const confirmedCount = state?.events.filter((e) => e.txHash && !e.simulated).length ?? 0;

  const contractHeadLabel = liveMode
    ? contractHead
      ? `Contract head read · ${contractHead.seq} events · ${contractHead.head.slice(0, 8)}…`
      : contractHeadPending
        ? "Contract head read pending…"
        : undefined
    : simulatedMode
      ? "Local log only — simulated backend"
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
              {phase === "funding" ? setupStep ?? "Setting up…" : "Run Testnet demo"}
            </button>
          }
        >
          <div className="rounded-xl border border-line bg-graphite/40 p-4 text-[14px] text-secondary">
            {phase === "funding" && (
              <p role="status" className="text-amber">
                {setupStep ?? "Setting up four Testnet accounts"}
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
      <EscrowWorkspaceLayout
        agreement={state.agreement}
        events={state.events}
        vaultPose={vaultPose}
        vaultMotion={vaultMotion}
        confirmedOnChainCount={confirmedCount}
        contractHeadLabel={contractHeadLabel}
        liveRegion={liveAnnouncement}
        proofTxHash={state.events.find((e) => e.action === "proof" && e.milestoneIndex === 0)?.txHash}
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
                if (!state) return;
                clearPolicyForContext();
                setState({ ...state, role: r, activeMilestone: r === "agent" ? 0 : state.activeMilestone });
              }}
            />
            <select
              className="min-h-11 rounded-lg border border-line bg-ink px-3 text-[14px]"
              value={activeIndex}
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
          {phase === "policy_demo" ? (
            <div className="space-y-2">
              <p className="text-[14px] font-semibold text-soft-red">Simulated missing-proof example (code 9)</p>
              <p className="text-[13px] text-secondary">
                Illustrative policy gate only — not a failed on-chain transaction. Writes disabled.
              </p>
              <PolicyGatePanel policy={policyByMilestone[1] ?? null} />
              <button type="button" className="min-h-11 rounded-lg border border-line px-4" onClick={exitPolicyFailDemo}>
                Back to live receipts
              </button>
            </div>
          ) : (
            <>
              {(setupStep || busy) && (
                <p role="status" className="text-[13px] text-amber">
                  {setupStep ?? "Running Testnet flow…"}
                  {runStartedAt.current && ` · ${Math.round((Date.now() - runStartedAt.current) / 1000)}s`}
                </p>
              )}
              {phase === "done" && !setupStep && (
                <p role="status" className="text-[13px] text-mint">
                  Demo complete — {confirmedCount} Testnet receipts confirmed
                  {liveMode ? "" : " (simulated rows labeled separately)"}.
                </p>
              )}
              {policy && activeMilestone && !isTerminal(activeMilestone.status) && (
                <PolicyGatePanel policy={policy} />
              )}
              {activeMilestone && isTerminal(activeMilestone.status) && (
                <p className="text-[13px] text-secondary">Terminal milestone — receipts and evidence only.</p>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!bundle || busy}
                  onClick={() => bundle && enterPolicyFailDemo()}
                  className="rounded-lg border border-line px-3 py-2 text-[13px] disabled:opacity-40"
                >
                  Simulated missing-proof example
                </button>
                {canFund(role, activeMilestone?.status ?? "created", busy) && (
                  <button type="button" className="rounded-lg border border-line px-3 py-2 text-[13px]" onClick={() => void runManualFund()}>
                    Fund milestone
                  </button>
                )}
                {canSubmitProof(role, activeMilestone?.status ?? "created", busy) && (
                  <button type="button" className="rounded-lg border border-line px-3 py-2 text-[13px]" onClick={() => void runManualProof()}>
                    Submit sample proof hash
                  </button>
                )}
                {canRelease(role, activeMilestone?.status ?? "created", policy, busy, disputedBlocking) && (
                  <button type="button" className="rounded-lg border border-line px-3 py-2 text-[13px]" onClick={() => void runManualRelease()}>
                    Release (policy)
                  </button>
                )}
                {canDispute(role, activeMilestone?.status ?? "created", busy) && (
                  <button type="button" className="rounded-lg border border-line px-3 py-2 text-[13px]" onClick={() => void runManualDispute()}>
                    Open dispute
                  </button>
                )}
                {canResolve(role, activeMilestone?.status ?? "created", busy) && (
                  <button type="button" className="rounded-lg border border-line px-3 py-2 text-[13px]" onClick={() => void runManualResolve()}>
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
            </>
          )}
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
    </div>
  );
}