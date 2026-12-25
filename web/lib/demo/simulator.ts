import {
  advanceAuditHead,
  hexFromBytes,
  payloadAmount,
  payloadSplit,
  verifyChainLinks,
  type ChainEventInput,
} from "../audit/chain";
import { newDemoAgreementId } from "./agreement-id";
import type {
  AgreementView,
  AuditEvent,
  MilestoneStatus,
  PolicyCheck,
} from "../stellar/backend";

export { newDemoAgreementId } from "./agreement-id";

export interface DemoState {
  agreementId: string;
  agreement: AgreementView;
  events: AuditEvent[];
  auditHead: string;
  activeStep: number;
  activeMilestone: number;
  role: "client" | "provider" | "agent" | "arbiter";
  policy: PolicyCheck | null;
  liveChain: boolean;
  scopeHashHex: string;
}

const STROOPS = 10_000_000n;

export function withAgreementId(state: DemoState, id: string): DemoState {
  return {
    ...state,
    agreementId: id,
    agreement: { ...state.agreement, id },
  };
}

export function withMilestoneDueLedgers(state: DemoState, dues: number[]): DemoState {
  const milestones = state.agreement.milestones.map((m, i) =>
    dues[i] !== undefined ? { ...m, dueLedger: dues[i]! } : m,
  );
  return { ...state, agreement: { ...state.agreement, milestones } };
}

export function createInitialDemoState(bundle: {
  provider: string;
  client: string;
  agent: string;
  arbiter: string;
}): DemoState {
  const agreementId = newDemoAgreementId();
  const scopeHashHex = "ab".repeat(32);
  const agreement: AgreementView = {
    id: agreementId,
    provider: bundle.provider,
    client: bundle.client,
    agent: bundle.agent,
    arbiter: bundle.arbiter,
    milestones: [
      { index: 0, amount: "10", status: "created", dueLedger: 500_000 },
      { index: 1, amount: "5", status: "created", dueLedger: 510_000 },
    ],
    auditHead: "0".repeat(64),
  };
  return {
    agreementId,
    agreement,
    events: [],
    auditHead: "0".repeat(64),
    activeStep: 0,
    activeMilestone: 0,
    role: "client",
    policy: null,
    liveChain: false,
    scopeHashHex,
  };
}

async function appendChainEvent(
  state: DemoState,
  input: {
    action: string;
    detail?: string;
    milestoneIndex?: number;
    txHash?: string;
    simulated?: boolean;
    chainInput: ChainEventInput;
  },
): Promise<DemoState> {
  const seq = state.events.length + 1;
  const chainHash = await advanceAuditHead({
    prevHeadHex: state.auditHead,
    seq,
    action: input.chainInput.action,
    agreementId: input.chainInput.agreementId,
    index: input.chainInput.index,
    payload: input.chainInput.payload,
  });
  const event: AuditEvent = {
    id: String(seq),
    at: new Date().toISOString(),
    action: input.action,
    milestoneIndex: input.milestoneIndex,
    txHash: input.txHash,
    simulated: input.simulated ?? !input.txHash,
    detail: input.detail,
    chainHash,
    chainInput: {
      action: input.chainInput.action,
      index: input.chainInput.index,
      payloadHex: input.chainInput.payload?.length
        ? hexFromBytes(input.chainInput.payload)
        : undefined,
    },
  };
  return {
    ...state,
    auditHead: chainHash,
    agreement: { ...state.agreement, auditHead: chainHash },
    events: [event, ...state.events],
  };
}

function payloadFromEvent(e: DemoState["events"][0]): Uint8Array | undefined {
  const hex = e.chainInput?.payloadHex;
  if (!hex) return undefined;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export async function verifyDemoAuditChain(state: DemoState): Promise<boolean> {
  if (state.events.length === 0) return false;
  const rows = state.events.map((e) => ({
    chainHash: e.chainHash,
    chainInput: {
      action: e.chainInput?.action ?? e.action,
      agreementId: e.chainInput?.agreementId ?? BigInt(state.agreementId),
      index: e.chainInput?.index ?? e.milestoneIndex ?? 0,
      payload: payloadFromEvent(e),
    },
  }));
  return verifyChainLinks(rows);
}

export function setMilestoneStatus(state: DemoState, index: number, status: MilestoneStatus): DemoState {
  const milestones = state.agreement.milestones.map((m) => (m.index === index ? { ...m, status } : m));
  return { ...state, agreement: { ...state.agreement, milestones }, activeMilestone: index };
}

export async function recordCreated(state: DemoState, txHash?: string): Promise<DemoState> {
  return appendChainEvent(state, {
    action: "created",
    detail: "Agreement with 2 milestones",
    txHash,
    simulated: !txHash,
    chainInput: { action: "created", agreementId: BigInt(state.agreementId), index: 0 },
  });
}

export async function recordAccepted(state: DemoState, txHash?: string): Promise<DemoState> {
  const s = setMilestoneStatus(setMilestoneStatus(state, 0, "accepted"), 1, "accepted");
  return appendChainEvent(s, {
    action: "accepted",
    detail: "Client confirmed scope hash",
    txHash,
    simulated: !txHash,
    chainInput: { action: "accepted", agreementId: BigInt(s.agreementId), index: 0 },
  });
}

export async function recordFunded(state: DemoState, index: number, txHash?: string): Promise<DemoState> {
  const amount = index === 0 ? 10n * STROOPS : 5n * STROOPS;
  const s = setMilestoneStatus(state, index, "funded");
  return appendChainEvent(s, {
    action: "funded",
    detail: `Milestone ${index + 1} funded`,
    milestoneIndex: index,
    txHash,
    simulated: !txHash,
    chainInput: {
      action: "funded",
      agreementId: BigInt(s.agreementId),
      index,
      payload: payloadAmount(amount),
    },
  });
}

export async function recordProof(state: DemoState, index: number, txHash?: string): Promise<DemoState> {
  const s = setMilestoneStatus(state, index, "proof_submitted");
  const proof = new Uint8Array(32).fill(index + 7);
  return appendChainEvent(s, {
    action: "proof",
    detail: "Agent posted deliverable hash",
    milestoneIndex: index,
    txHash,
    simulated: !txHash,
    chainInput: {
      action: "proof",
      agreementId: BigInt(s.agreementId),
      index,
      payload: proof,
    },
  });
}

export async function recordReleased(state: DemoState, index: number, txHash?: string): Promise<DemoState> {
  const amount = index === 0 ? 10n * STROOPS : 5n * STROOPS;
  const s = setMilestoneStatus(state, index, "released");
  return appendChainEvent(s, {
    action: "released",
    detail: `Milestone ${index + 1} released to provider`,
    milestoneIndex: index,
    txHash,
    simulated: !txHash,
    chainInput: {
      action: "released",
      agreementId: BigInt(s.agreementId),
      index,
      payload: payloadAmount(amount),
    },
  });
}

export async function recordDisputed(state: DemoState, index: number, txHash?: string): Promise<DemoState> {
  const s = setMilestoneStatus(state, index, "disputed");
  const reason = new Uint8Array(32).fill(0xdd);
  return appendChainEvent(s, {
    action: "disputed",
    detail: "Dispute opened",
    milestoneIndex: index,
    txHash,
    simulated: !txHash,
    chainInput: { action: "disputed", agreementId: BigInt(s.agreementId), index, payload: reason },
  });
}

export async function recordResolved(
  state: DemoState,
  index: number,
  txHash?: string,
  providerBps = 6000,
): Promise<DemoState> {
  const total = milestoneAmountStroops(state, index);
  const providerAmt = (total * BigInt(providerBps)) / 10_000n;
  const clientAmt = total - providerAmt;
  const milestones = state.agreement.milestones.map((m) =>
    m.index === index ? { ...m, status: "resolved" as const, providerBps } : m,
  );
  const s: DemoState = {
    ...state,
    agreement: { ...state.agreement, milestones },
    activeMilestone: index,
  };
  return appendChainEvent(s, {
    action: "resolved",
    detail: `Arbiter split ${providerBps / 100}/${(10_000 - providerBps) / 100}`,
    milestoneIndex: index,
    txHash,
    simulated: !txHash,
    chainInput: {
      action: "resolved",
      agreementId: BigInt(s.agreementId),
      index,
      payload: payloadSplit(providerAmt, clientAmt),
    },
  });
}

function milestoneAmountStroops(state: DemoState, index: number): bigint {
  const xlm = parseFloat(state.agreement.milestones[index]!.amount);
  return BigInt(Math.round(xlm * Number(STROOPS)));
}

export function appendClaimableFallbackNote(state: DemoState): DemoState {
  const event: AuditEvent = {
    id: String(state.events.length + 1),
    at: new Date().toISOString(),
    action: "fallback_note",
    detail:
      "Dispute arbitration requires Soroban contract mode — skipped in claimable fallback",
    simulated: true,
  };
  return { ...state, events: [event, ...state.events] };
}

export async function recordRefunded(state: DemoState, index: number, txHash?: string): Promise<DemoState> {
  const amount = milestoneAmountStroops(state, index);
  const s = setMilestoneStatus(state, index, "refunded");
  return appendChainEvent(s, {
    action: "refunded",
    detail: "Timeout refund to client",
    milestoneIndex: index,
    txHash,
    simulated: !txHash,
    chainInput: {
      action: "refunded",
      agreementId: BigInt(s.agreementId),
      index,
      payload: payloadAmount(amount),
    },
  });
}

export function policyPass(): PolicyCheck {
  return {
    passed: true,
    reasonCode: 0,
    reasons: [],
    checks: [
      { id: "funded", label: "Milestone funded", ok: true },
      { id: "proof", label: "Proof hash on-chain", ok: true },
      { id: "order", label: "Prior milestones complete", ok: true },
      { id: "dispute", label: "Not in dispute", ok: true },
      { id: "due", label: "Due date rules satisfied", ok: true },
    ],
  };
}

export function policyFailMissingProof(): PolicyCheck {
  return {
    passed: false,
    reasonCode: 9,
    reasons: ["Proof missing — release disabled"],
    checks: [
      { id: "funded", label: "Milestone funded", ok: true },
      { id: "proof", label: "Proof hash on-chain", ok: false },
      { id: "order", label: "Prior milestones complete", ok: true },
      { id: "dispute", label: "Not in dispute", ok: true },
      { id: "due", label: "Due date rules satisfied", ok: true },
    ],
  };
}