"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  verifyDemoAuditChain,
  type DemoState,
} from "@/lib/demo/simulator";
import {
  proofHashDemo,
  scopeHashDemo,
  SorobanBackend,
  sorobanReachable,
} from "@/lib/stellar/soroban-backend";
import { waitForLedgerPastDue } from "@/lib/stellar/invoke";
import { FallbackNotice } from "./FallbackNotice";
import { MilestoneStepper } from "./MilestoneStepper";
import { PolicyGatePanel } from "./PolicyGatePanel";
import { RoleSwitcher } from "./RoleSwitcher";
import { AuditTrail } from "./AuditTrail";
import { ExplorerStrip } from "./ExplorerStrip";

type Phase = "idle" | "funding" | "running" | "done" | "error" | "policy_demo";

export function DemoWorkspace({
  autoRun,
  backendMode,
}: {
  autoRun?: boolean;
  backendMode: "soroban" | "claimable";
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [bundle, setBundle] = useState<DemoKeyBundle | null>(null);
  const [state, setState] = useState<DemoState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [policy, setPolicy] = useState<PolicyCheck | null>(null);
  const [chainVerified, setChainVerified] = useState(false);
  const [liveMode, setLiveMode] = useState(false);
  const [simulatedMode, setSimulatedMode] = useState(false);
  const [agreementId, setAgreementId] = useState<string | null>(null);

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

  const syncAgreementView = useCallback(async (s: DemoState) => {
    try {
      await fetch("/api/demo/agreement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agreement: s.agreement, events: s.events }),
      });
    } catch {
      /* demo sync best-effort */
    }
  }, []);

  const applyState = useCallback(
    async (s: DemoState, p: PolicyCheck | null) => {
      setState(s);
      if (p) setPolicy(p);
      await syncAgreementView(s);
      const ok = await verifyDemoAuditChain(s);
      setChainVerified(ok);
    },
    [syncAgreementView],
  );

  const runMainScript = useCallback(
    async (keys: DemoKeyBundle, backend: EscrowBackend) => {
      const onLive = backend.name === "soroban";
      setLiveMode(onLive);
      setSimulatedMode(backend.name === "simulated");
      let s = createInitialDemoState(keys);
      s.liveChain = onLive;

      const created = await backend.createDemoAgreement({
        provider: keys.provider,
        client: keys.client,
        agent: keys.agent,
        arbiter: keys.arbiter,
        scopeHash: scopeHex,
        amounts: ["10", "5"],
        dueLedgers: [500_000, 510_000],
      });
      setAgreementId(created.agreementId);
      s = withAgreementId(s, created.agreementId);
      if ("dueLedgers" in created && Array.isArray(created.dueLedgers)) {
        s = withMilestoneDueLedgers(s, created.dueLedgers);
      }
      s = await recordCreated(s, created.txHash);
      await applyState(s, null);

      const acc = await backend.acceptAgreement(created.agreementId, keys.client, scopeHex);
      s = await recordAccepted(s, acc.txHash);
      await applyState(s, null);

      const f1 = await backend.fundMilestone(created.agreementId, 0);
      s = await recordFunded(s, 0, f1.txHash);
      await applyState(s, null);

      const proof = Array.from(proofHashDemo(1))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      const pr = await backend.submitProof(created.agreementId, 0, proof);
      s = await recordProof(s, 0, pr.txHash);
      const pol = onLive ? await backend.checkPolicy(created.agreementId, 0) : policyPass();
      await applyState(s, pol);

      const rel = await backend.releaseMilestone(created.agreementId, 0);
      s = await recordReleased(s, 0, rel.txHash);
      await applyState(s, pol);

      const f2 = await backend.fundMilestone(created.agreementId, 1);
      s = await recordFunded(s, 1, f2.txHash);
      await applyState(s, null);

      if (backend.name === "claimable") {
        s = appendClaimableFallbackNote(s);
        await applyState(s, null);
        setPhase("done");
        return;
      }

      const disp = await backend.openDispute(created.agreementId, 1, proof);
      s = await recordDisputed(s, 1, disp.txHash);
      await applyState(s, null);

      const res = await backend.resolveDispute(created.agreementId, 1, 6000);
      s = await recordResolved(s, 1, res.txHash);
      await applyState(s, null);
      setPhase("done");
    },
    [applyState, scopeHex],
  );

  const runPolicyFailDemo = useCallback(
    async (keys: DemoKeyBundle) => {
      let s = createInitialDemoState(keys);
      s = setMilestoneStatus(s, 0, "funded");
      const pol = policyFailMissingProof();
      await applyState(s, pol);
      setPhase("policy_demo");
    },
    [applyState],
  );

  const runTimeoutRefund = useCallback(
    async (keys: DemoKeyBundle) => {
      setError(null);
      try {
        const backend = await resolveBackend(keys);
        const idx = 1;
        let s = state ?? createInitialDemoState(keys);

        if (backend.name === "soroban") {
          const created = await backend.createDemoAgreement({
            provider: keys.provider,
            client: keys.client,
            agent: keys.agent,
            arbiter: keys.arbiter,
            scopeHash: scopeHex,
            amounts: ["10", "5"],
            dueLedgers: [500_000, 510_000],
          });
          setAgreementId(created.agreementId);
          s = withAgreementId(createInitialDemoState(keys), created.agreementId);
          if ("dueLedgers" in created && Array.isArray(created.dueLedgers)) {
            s = withMilestoneDueLedgers(s, created.dueLedgers);
          }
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
          const f1 = await backend.fundMilestone(created.agreementId, idx);
          s = await recordFunded(s, idx, f1.txHash);
          const due =
            created.dueLedgers?.[idx] ?? s.agreement.milestones[idx]!.dueLedger;
          await waitForLedgerPastDue(due);
          const ref = await backend.refundMilestone(created.agreementId, idx);
          s = await recordRefunded(s, idx, ref.txHash);
          await applyState(s, null);
          return;
        }

        const id = agreementId ?? s.agreementId;
        const st = s.agreement.milestones[idx]!.status;
        if (st === "resolved" || st === "released" || st === "refunded" || st === "disputed") {
          s = setMilestoneStatus(s, idx, "funded");
        }
        if (s.agreement.milestones[idx]!.status === "created") {
          const acc = await backend.acceptAgreement(id, keys.client, scopeHex);
          s = await recordAccepted(s, acc.txHash);
          const f = await backend.fundMilestone(id, idx);
          s = await recordFunded(s, idx, f.txHash);
        }
        const ref = await backend.refundMilestone(id, idx);
        s = await recordRefunded(s, idx, ref.txHash);
        await applyState(s, null);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Timeout refund failed";
        setError(msg);
      }
    },
    [agreementId, applyState, resolveBackend, scopeHex, state],
  );

  const runManualFund = useCallback(async () => {
    if (!bundle || !state) return;
    const backend = await resolveBackend(bundle);
      const id = agreementId ?? state?.agreementId ?? "1";
    let s = state;
    const m = s.agreement.milestones[activeIndex]!;
    if (m.status === "created") {
      const acc = await backend.acceptAgreement(id, bundle.client, scopeHex);
      s = await recordAccepted(s, acc.txHash);
    }
    const f = await backend.fundMilestone(id, activeIndex);
    s = await recordFunded(s, activeIndex, f.txHash);
    await applyState(s, null);
  }, [activeIndex, agreementId, applyState, bundle, resolveBackend, scopeHex, state]);

  const runManualProof = useCallback(async () => {
    if (!bundle || !state) return;
    const backend = await resolveBackend(bundle);
      const id = agreementId ?? state?.agreementId ?? "1";
    const proof = Array.from(proofHashDemo(activeIndex + 1))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const pr = await backend.submitProof(id, activeIndex, proof);
    const s = await recordProof(state, activeIndex, pr.txHash);
    const pol = liveMode ? await backend.checkPolicy(id, activeIndex) : policyPass();
    await applyState(s, pol);
  }, [activeIndex, agreementId, applyState, bundle, liveMode, resolveBackend, state]);

  const runManualRelease = useCallback(async () => {
    if (!bundle || !state || !policy?.passed) return;
    const backend = await resolveBackend(bundle);
      const id = agreementId ?? state?.agreementId ?? "1";
    const rel = await backend.releaseMilestone(id, activeIndex);
    const s = await recordReleased(state, activeIndex, rel.txHash);
    await applyState(s, policy);
  }, [activeIndex, agreementId, applyState, bundle, policy, resolveBackend, state]);

  const runManualDispute = useCallback(async () => {
    if (!bundle || !state) return;
    const backend = await resolveBackend(bundle);
      const id = agreementId ?? state?.agreementId ?? "1";
    const proof = Array.from(proofHashDemo(activeIndex + 1))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const disp = await backend.openDispute(id, activeIndex, proof);
    const s = await recordDisputed(state, activeIndex, disp.txHash);
    await applyState(s, null);
  }, [activeIndex, agreementId, applyState, bundle, resolveBackend, state]);

  const runManualResolve = useCallback(async () => {
    if (!bundle || !state) return;
    const backend = await resolveBackend(bundle);
      const id = agreementId ?? state?.agreementId ?? "1";
    const res = await backend.resolveDispute(id, activeIndex, 6000);
    const s = await recordResolved(state, activeIndex, res.txHash);
    await applyState(s, null);
  }, [activeIndex, agreementId, applyState, bundle, resolveBackend, state]);

  const launch = useCallback(async () => {
    setError(null);
    setPhase("funding");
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
    }
  }, [resolveBackend, runMainScript]);

  useEffect(() => {
    if (autoRun && phase === "idle") void launch();
  }, [autoRun, launch, phase]);

  const actionHint = useMemo(() => {
    const m = state?.agreement.milestones[activeIndex];
    if (!m) return "Launch demo to begin.";
    const map: Record<EscrowRole, string> = {
      client: "Fund milestones, accept scope, release after policy PASS, or open disputes.",
      provider: "Create agreements and submit proofs when acting as provider.",
      agent: "Submit proof hashes for funded milestones.",
      arbiter: "Resolve disputes with a provider/client split.",
    };
    return `${map[role]} (M${activeIndex + 1} · ${m.status})`;
  }, [activeIndex, role, state]);

  const verifiedLabel = liveMode
    ? "audit chain verified ✓ (on-chain head pending read)"
    : simulatedMode
      ? "audit chain verified ✓ (simulated SHA-256 demo)"
      : "audit chain verified ✓ (simulated SHA-256 demo)";

  return (
    <div className="pb-28 lg:pb-0">
      {backendMode === "claimable" && <FallbackNotice />}
      <div className="grid gap-4 lg:grid-cols-[280px_1fr_360px]">
        <section aria-label="Agreement and milestones" className="space-y-4">
          <h1 className="text-[18px] font-semibold text-primary">Agreement & milestones</h1>
          {agreementId && (
            <span data-testid="agreement-id" className="sr-only">
              {agreementId}
            </span>
          )}
          {state ? (
            <MilestoneStepper agreement={state.agreement} activeIndex={activeIndex} />
          ) : (
            <p className="text-[13px] text-muted">Launch the demo to create a sample agreement.</p>
          )}
        </section>

        <section className="space-y-4" aria-label="Actions">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[18px] font-semibold text-primary">Action panel</h2>
            <RoleSwitcher
              value={role}
              onChange={(r) => state && setState({ ...state, role: r })}
            />
          </div>
          <p className="text-[13px] text-secondary">{actionHint}</p>
          <PolicyGatePanel policy={policy} />
          <div className="flex flex-wrap gap-2">
            <RoleActionButton
              label="Show policy FAIL"
              visible={role === "client"}
              disabled={!bundle || phase === "running"}
              onClick={() => bundle && void runPolicyFailDemo(bundle)}
            />
            <RoleActionButton
              label="Fund milestone"
              visible={role === "client"}
              disabled={!state || phase === "running"}
              onClick={() => void runManualFund()}
            />
            <RoleActionButton
              label="Submit proof"
              visible={role === "agent" || role === "provider"}
              disabled={!state || phase === "running"}
              onClick={() => void runManualProof()}
            />
            <RoleActionButton
              label="Release (policy)"
              visible={role === "client"}
              disabled={!state || !policy?.passed || phase === "running"}
              onClick={() => void runManualRelease()}
            />
            <RoleActionButton
              label="Open dispute"
              visible={role === "client" || role === "provider"}
              disabled={!state || phase === "running"}
              onClick={() => void runManualDispute()}
            />
            <RoleActionButton
              label="Arbiter split"
              visible={role === "arbiter"}
              disabled={!state || phase === "running"}
              onClick={() => void runManualResolve()}
            />
            <RoleActionButton
              label="Show timeout refund"
              visible={!!state}
              disabled={phase === "running" || phase === "funding"}
              onClick={() => {
                if (bundle) void runTimeoutRefund(bundle);
              }}
            />
          </div>
          <div className="rounded-lg border border-border bg-surface p-4">
            {phase === "funding" && (
              <p className="text-[13px] text-pending" role="status">
                Funding demo accounts via Friendbot…
              </p>
            )}
            {(phase === "idle" || phase === "error") && (
              <button
                type="button"
                onClick={() => void launch()}
                className="w-full rounded-md bg-zilla py-2.5 text-[15px] font-semibold text-white hover:brightness-110"
              >
                {phase === "error" ? "Retry demo" : "One-click demo"}
              </button>
            )}
            {phase === "running" && (
              <p className="text-[13px] text-secondary" role="status">
                Running flow on {liveMode ? "Stellar testnet" : "simulated demo"}…
              </p>
            )}
            {phase === "done" && (
              <p className="text-[13px] text-success" role="status">
                Demo complete — {liveMode ? "real testnet transactions" : "simulated rows only"} in the audit
                trail. Explorer links appear only for confirmed on-chain hashes.
              </p>
            )}
            {phase === "policy_demo" && (
              <p className="text-[13px] text-error" role="status">
                Policy FAIL demo — release disabled until proof is on-chain.
              </p>
            )}
            {error && (
              <p className="text-[13px] text-error" role="alert">
                {error}
              </p>
            )}
            <p className="mt-3 text-[12px] text-muted">
              Demo keys live in sessionStorage (testnet only). No secrets are stored server-side.
            </p>
          </div>
        </section>

        <AuditTrail
          events={state?.events ?? []}
          verified={chainVerified && (state?.events.length ?? 0) > 0}
          verifiedLabel={verifiedLabel}
        />
      </div>
      {bundle && (
        <ExplorerStrip
          accounts={{
            client: bundle.client,
            provider: bundle.provider,
            agent: bundle.agent,
            arbiter: bundle.arbiter,
          }}
        />
      )}
    </div>
  );
}

function RoleActionButton({
  label,
  visible,
  disabled,
  onClick,
}: {
  label: string;
  visible: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  if (!visible) return null;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-md border border-border bg-raised px-3 py-1.5 text-[13px] font-medium text-primary disabled:cursor-not-allowed disabled:opacity-40"
    >
      {label}
    </button>
  );
}