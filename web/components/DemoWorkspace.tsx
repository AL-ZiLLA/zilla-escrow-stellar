"use client";

import { useCallback, useEffect, useState } from "react";
import {
  createDemoBundle,
  DEMO_KEYS_STORAGE,
  fundDemoAccounts,
  type DemoKeyBundle,
} from "@/lib/stellar/accounts";
import type { EscrowRole, PolicyCheck } from "@/lib/stellar/backend";
import { getBackendFromEnv } from "@/lib/stellar/backend";
import {
  createInitialDemoState,
  pushEvent,
  setMilestoneStatus,
  type DemoState,
} from "@/lib/demo/simulator";
import { FallbackNotice } from "./FallbackNotice";
import { MilestoneStepper } from "./MilestoneStepper";
import { PolicyGatePanel } from "./PolicyGatePanel";
import { RoleSwitcher } from "./RoleSwitcher";
import { AuditTrail } from "./AuditTrail";
import { ExplorerStrip } from "./ExplorerStrip";

type Phase = "idle" | "funding" | "running" | "done" | "error";

export function DemoWorkspace({ autoRun }: { autoRun?: boolean }) {
  const backend = getBackendFromEnv();
  const [phase, setPhase] = useState<Phase>("idle");
  const [bundle, setBundle] = useState<DemoKeyBundle | null>(null);
  const [state, setState] = useState<DemoState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [policy, setPolicy] = useState<PolicyCheck | null>(null);

  const runScript = useCallback(async (keys: DemoKeyBundle) => {
    let s = createInitialDemoState(keys);
    const steps: Array<() => typeof s> = [
      () => pushEvent(s, "created", "Agreement with 2 milestones"),
      () => {
        s = setMilestoneStatus(s, 0, "accepted");
        s = setMilestoneStatus(s, 1, "accepted");
        return pushEvent(s, "accepted", "Client confirmed scope hash");
      },
      () => {
        s = setMilestoneStatus(s, 0, "funded");
        return pushEvent(s, "funded", "M1 locked in contract", 0);
      },
      () => {
        s = setMilestoneStatus(s, 0, "proof_submitted");
        return pushEvent(s, "proof", "Agent posted deliverable hash", 0);
      },
      () => {
        setPolicy({ passed: true, reasonCode: 0, reasons: [] });
        return s;
      },
      () => {
        s = setMilestoneStatus(s, 0, "released");
        return pushEvent(s, "released", "M1 paid to provider", 0);
      },
      () => {
        s = setMilestoneStatus(s, 1, "funded");
        return pushEvent(s, "funded", "M2 funded", 1);
      },
      () => {
        s = setMilestoneStatus(s, 1, "disputed");
        return pushEvent(s, "disputed", "Client opened dispute", 1);
      },
      () => {
        s = setMilestoneStatus(s, 1, "resolved");
        return pushEvent(s, "resolved", "Arbiter split 60/40", 1);
      },
    ];
    for (const step of steps) {
      await new Promise((r) => setTimeout(r, 400));
      s = step();
      setState({ ...s });
    }
    setPhase("done");
  }, []);

  const launch = useCallback(async () => {
    setError(null);
    setPhase("funding");
    try {
      const b = createDemoBundle();
      if (typeof window !== "undefined") {
        sessionStorage.setItem(DEMO_KEYS_STORAGE, JSON.stringify(b));
      }
      await fundDemoAccounts(b);
      setBundle(b);
      setPhase("running");
      const initial = createInitialDemoState(b);
      setState(initial);
      await runScript(b);
    } catch (e) {
      setPhase("error");
      setError(e instanceof Error ? e.message : "Demo failed");
    }
  }, [runScript]);

  useEffect(() => {
    if (autoRun && phase === "idle") {
      void launch();
    }
  }, [autoRun, launch, phase]);

  const role = state?.role ?? "client";

  return (
    <div>
      {backend === "claimable" && <FallbackNotice />}
      <div className="grid gap-4 lg:grid-cols-[280px_1fr_360px]">
        <section aria-label="Agreement and milestones" className="space-y-4">
          <h1 className="text-[18px] font-semibold text-primary">Agreement & milestones</h1>
          {state ? (
            <MilestoneStepper agreement={state.agreement} activeIndex={state.activeStep} />
          ) : (
            <p className="text-[13px] text-muted">Launch the demo to create a sample agreement.</p>
          )}
        </section>

        <section className="space-y-4" aria-label="Actions">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[18px] font-semibold text-primary">Action panel</h2>
            <RoleSwitcher
              value={role}
              onChange={(r) => state && setState({ ...state, role: r as EscrowRole })}
            />
          </div>
          <PolicyGatePanel policy={policy} />
          <div className="rounded-lg border border-border bg-surface p-4">
            {phase === "funding" && (
              <p className="text-[13px] text-pending" role="status">
                Funding demo accounts via Friendbot…
              </p>
            )}
            {phase === "idle" && (
              <button
                type="button"
                onClick={() => void launch()}
                className="w-full rounded-md bg-zilla py-2.5 text-[15px] font-semibold text-white hover:brightness-110"
              >
                One-click demo
              </button>
            )}
            {phase === "running" && (
              <p className="text-[13px] text-secondary" role="status">
                Running scripted flow (create → fund → proof → release → dispute)…
              </p>
            )}
            {phase === "done" && (
              <p className="text-[13px] text-success" role="status">
                Demo complete — open audit links on testnet explorer rows.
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

        <AuditTrail events={state?.events ?? []} verified={phase === "done"} />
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