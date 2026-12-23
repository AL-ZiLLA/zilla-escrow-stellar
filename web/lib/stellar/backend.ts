export type EscrowRole = "client" | "provider" | "agent" | "arbiter";

export type MilestoneStatus =
  | "created"
  | "accepted"
  | "funded"
  | "proof_submitted"
  | "released"
  | "refunded"
  | "disputed"
  | "resolved";

export interface AuditEvent {
  id: string;
  at: string;
  action: string;
  milestoneIndex?: number;
  txHash?: string;
  detail?: string;
  chainHash?: string;
}

export interface PolicyCheck {
  passed: boolean;
  reasonCode: number;
  reasons: string[];
}

export interface AgreementView {
  id: string;
  provider: string;
  client: string;
  agent: string;
  arbiter: string;
  milestones: Array<{
    index: number;
    amount: string;
    status: MilestoneStatus;
    dueLedger: number;
    proofHash?: string;
  }>;
  auditHead?: string;
}

export interface EscrowBackend {
  readonly name: "soroban" | "claimable";
  createDemoAgreement(input: {
    provider: string;
    client: string;
    agent: string;
    arbiter: string;
    scopeHash: string;
    amounts: string[];
    dueLedgers: number[];
  }): Promise<{ agreementId: string; txHash?: string }>;
  acceptAgreement(id: string, client: string, scopeHash: string): Promise<{ txHash?: string }>;
  fundMilestone(id: string, index: number): Promise<{ txHash?: string }>;
  submitProof(id: string, index: number, proofHash: string): Promise<{ txHash?: string }>;
  checkPolicy(id: string, index: number): Promise<PolicyCheck>;
  releaseMilestone(id: string, index: number): Promise<{ txHash?: string }>;
  refundMilestone(id: string, index: number): Promise<{ txHash?: string }>;
  openDispute(id: string, index: number, reasonHash: string): Promise<{ txHash?: string }>;
  resolveDispute(id: string, index: number, providerBps: number): Promise<{ txHash?: string }>;
  getAgreement(id: string): Promise<AgreementView>;
}

export function getBackendFromEnv(): "soroban" | "claimable" {
  const backend = process.env.ESCROW_BACKEND ?? "soroban";
  if (backend === "claimable") return "claimable";
  return "soroban";
}