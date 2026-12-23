import type { AgreementView, EscrowBackend, PolicyCheck } from "./backend";

/** Dec 25 fallback — claimable balances backend (scaffold). */
export class ClaimableBackend implements EscrowBackend {
  readonly name = "claimable" as const;

  async createDemoAgreement(input: {
    provider: string;
    client: string;
    agent: string;
    arbiter: string;
    scopeHash: string;
    amounts: string[];
    dueLedgers: number[];
  }): Promise<{ agreementId: string; txHash?: string }> {
    return { agreementId: `cb-${Date.now()}`, txHash: "simulated-claimable-create" };
  }

  async acceptAgreement(): Promise<{ txHash?: string }> {
    return { txHash: "simulated-accept" };
  }

  async fundMilestone(): Promise<{ txHash?: string }> {
    return { txHash: "simulated-fund" };
  }

  async submitProof(): Promise<{ txHash?: string }> {
    return { txHash: "simulated-proof-offchain" };
  }

  async checkPolicy(): Promise<PolicyCheck> {
    return {
      passed: true,
      reasonCode: 0,
      reasons: ["Proof recorded off-chain in fallback mode"],
    };
  }

  async releaseMilestone(): Promise<{ txHash?: string }> {
    return { txHash: "simulated-release" };
  }

  async refundMilestone(): Promise<{ txHash?: string }> {
    return { txHash: "simulated-refund" };
  }

  async openDispute(): Promise<{ txHash?: string }> {
    throw new Error("Dispute flow unavailable in claimable fallback mode.");
  }

  async resolveDispute(): Promise<{ txHash?: string }> {
    throw new Error("Arbiter split unavailable in claimable fallback mode.");
  }

  async getAgreement(id: string): Promise<AgreementView> {
    return {
      id,
      provider: "G_CB_PROVIDER",
      client: "G_CB_CLIENT",
      agent: "G_CB_AGENT",
      arbiter: "G_CB_ARBITER",
      milestones: [],
    };
  }
}