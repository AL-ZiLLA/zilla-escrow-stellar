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
  /** Off-chain scripted demo — never link to explorer */
  simulated?: boolean;
  chainInput?: {
    action: string;
    agreementId?: bigint;
    index: number;
    payloadHex?: string;
  };
}

export interface PolicyCheckItem {
  id: string;
  label: string;
  ok: boolean;
}

export interface PolicyCheck {
  passed: boolean;
  reasonCode: number;
  reasons: string[];
  checks?: PolicyCheckItem[];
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
    /** Basis points to provider when status is `resolved` (from confirmed split or curated example). */
    providerBps?: number;
  }>;
  auditHead?: string;
  /** On-chain event counter from Soroban agreement storage */
  eventSeq?: number;
}

export interface EscrowBackend {
  readonly name: "soroban" | "claimable" | "simulated";
  createDemoAgreement(input: {
    provider: string;
    client: string;
    agent: string;
    arbiter: string;
    scopeHash: string;
    amounts: string[];
    dueLedgers: number[];
    /** Standard uses far-future M2 due; timeout budgets setup headroom before expiry. */
    dueProfile?: "standard" | "timeout";
  }): Promise<{ agreementId: string; txHash?: string; dueLedgers?: number[] }>;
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
  const backend =
    process.env.NEXT_PUBLIC_ESCROW_BACKEND ??
    process.env.ESCROW_BACKEND ??
    "soroban";
  if (backend === "claimable") return "claimable";
  return "soroban";
}

export function getPublicBackendFromEnv(): "soroban" | "claimable" {
  return getBackendFromEnv();
}