import type { AgreementView, EscrowBackend, PolicyCheck } from "./backend";

const CONTRACT_ID = process.env.NEXT_PUBLIC_CONTRACT_ID;

/** Client-side Soroban backend — wired when contract ID is set on Vercel. */
export class SorobanBackend implements EscrowBackend {
  readonly name = "soroban" as const;

  private requireContract(): string {
    if (!CONTRACT_ID) {
      throw new Error(
        "NEXT_PUBLIC_CONTRACT_ID is not set. Deploy the contract to testnet or use demo simulation.",
      );
    }
    return CONTRACT_ID;
  }

  async createDemoAgreement(): Promise<{ agreementId: string; txHash?: string }> {
    void this.requireContract();
    throw new Error("Live Soroban writes from browser are enabled in Pass 2 deploy wiring.");
  }

  async acceptAgreement(): Promise<{ txHash?: string }> {
    throw new Error("Not wired in Pass 1 — use demo simulation mode.");
  }

  async fundMilestone(): Promise<{ txHash?: string }> {
    throw new Error("Not wired in Pass 1 — use demo simulation mode.");
  }

  async submitProof(): Promise<{ txHash?: string }> {
    throw new Error("Not wired in Pass 1 — use demo simulation mode.");
  }

  async checkPolicy(): Promise<PolicyCheck> {
    return { passed: true, reasonCode: 0, reasons: [] };
  }

  async releaseMilestone(): Promise<{ txHash?: string }> {
    throw new Error("Not wired in Pass 1 — use demo simulation mode.");
  }

  async refundMilestone(): Promise<{ txHash?: string }> {
    throw new Error("Not wired in Pass 1 — use demo simulation mode.");
  }

  async openDispute(): Promise<{ txHash?: string }> {
    throw new Error("Not wired in Pass 1 — use demo simulation mode.");
  }

  async resolveDispute(): Promise<{ txHash?: string }> {
    throw new Error("Not wired in Pass 1 — use demo simulation mode.");
  }

  async getAgreement(id: string): Promise<AgreementView> {
    void this.requireContract();
    return {
      id,
      provider: "G_DEMO_PROVIDER",
      client: "G_DEMO_CLIENT",
      agent: "G_DEMO_AGENT",
      arbiter: "G_DEMO_ARBITER",
      milestones: [],
    };
  }
}