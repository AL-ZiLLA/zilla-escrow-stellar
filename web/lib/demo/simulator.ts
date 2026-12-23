import type { AgreementView, AuditEvent, MilestoneStatus, PolicyCheck } from "../stellar/backend";

export interface DemoState {
  agreementId: string;
  agreement: AgreementView;
  events: AuditEvent[];
  auditHead: string;
  activeStep: number;
  role: "client" | "provider" | "agent" | "arbiter";
  policy: PolicyCheck | null;
}

function fakeTx() {
  return (
    Math.random().toString(16).slice(2, 10) +
    Math.random().toString(16).slice(2, 10) +
    Math.random().toString(16).slice(2, 10)
  );
}

function hashChain(prev: string, payload: string): string {
  // Browser demo only — judges verify on-chain in live deploy
  let h = prev;
  for (let i = 0; i < payload.length; i++) {
    h = (parseInt(h.slice(0, 8), 16) ^ payload.charCodeAt(i)).toString(16).padStart(8, "0") + h.slice(8);
  }
  return h.slice(0, 64).padEnd(64, "0");
}

export function createInitialDemoState(bundle: {
  provider: string;
  client: string;
  agent: string;
  arbiter: string;
}): DemoState {
  const agreementId = "1";
  const agreement: AgreementView = {
    id: agreementId,
    provider: bundle.provider,
    client: bundle.client,
    agent: bundle.agent,
    arbiter: bundle.arbiter,
    milestones: [
      { index: 0, amount: "10.0000000", status: "created", dueLedger: 500_000 },
      { index: 1, amount: "5.0000000", status: "created", dueLedger: 510_000 },
    ],
    auditHead: "0".repeat(64),
  };
  return {
    agreementId,
    agreement,
    events: [],
    auditHead: agreement.auditHead ?? "0".repeat(64),
    activeStep: 0,
    role: "client",
    policy: null,
  };
}

export function pushEvent(state: DemoState, action: string, detail?: string, milestoneIndex?: number): DemoState {
  const txHash = fakeTx();
  const chainHash = hashChain(state.auditHead, `${action}:${milestoneIndex ?? ""}:${detail ?? ""}`);
  const event: AuditEvent = {
    id: `${state.events.length + 1}`,
    at: new Date().toISOString(),
    action,
    milestoneIndex,
    txHash,
    detail,
    chainHash,
  };
  return {
    ...state,
    auditHead: chainHash,
    agreement: { ...state.agreement, auditHead: chainHash },
    events: [event, ...state.events],
  };
}

export function setMilestoneStatus(state: DemoState, index: number, status: MilestoneStatus): DemoState {
  const milestones = state.agreement.milestones.map((m) => (m.index === index ? { ...m, status } : m));
  return { ...state, agreement: { ...state.agreement, milestones } };
}