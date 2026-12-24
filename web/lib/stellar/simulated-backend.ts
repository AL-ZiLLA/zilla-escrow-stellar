import { newDemoAgreementId } from "@/lib/demo/agreement-id";
import type { AgreementView, EscrowBackend, PolicyCheck } from "./backend";

/** Local scripted demo — no Soroban writes; rows labeled simulated in the UI. */
export class SimulatedBackend implements EscrowBackend {
  readonly name = "simulated" as const;

  async createDemoAgreement(input: {
    provider: string;
    client: string;
    agent: string;
    arbiter: string;
    scopeHash: string;
    amounts: string[];
    dueLedgers: number[];
  }): Promise<{ agreementId: string; txHash?: string }> {
    void input;
    return { agreementId: newDemoAgreementId() };
  }

  async acceptAgreement(): Promise<{ txHash?: string }> {
    return {};
  }

  async fundMilestone(): Promise<{ txHash?: string }> {
    return {};
  }

  async submitProof(): Promise<{ txHash?: string }> {
    return {};
  }

  async checkPolicy(): Promise<PolicyCheck> {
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

  async releaseMilestone(): Promise<{ txHash?: string }> {
    return {};
  }

  async refundMilestone(): Promise<{ txHash?: string }> {
    return {};
  }

  async openDispute(): Promise<{ txHash?: string }> {
    return {};
  }

  async resolveDispute(): Promise<{ txHash?: string }> {
    return {};
  }

  async getAgreement(id: string): Promise<AgreementView> {
    return defaultSimulatedAgreement(id);
  }
}

export function defaultSimulatedAgreement(id: string): AgreementView {
  return {
    id,
    provider: "G_DEMO_PROVIDER_PLACEHOLDER",
    client: "G_DEMO_CLIENT_PLACEHOLDER",
    agent: "G_DEMO_AGENT_PLACEHOLDER",
    arbiter: "G_DEMO_ARBITER_PLACEHOLDER",
    milestones: [
      { index: 0, amount: "10.0000000", status: "created", dueLedger: 500_000 },
      { index: 1, amount: "5.0000000", status: "created", dueLedger: 510_000 },
    ],
    auditHead: "0".repeat(64),
  };
}