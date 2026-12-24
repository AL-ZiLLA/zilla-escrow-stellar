import type { AgreementView, EscrowBackend, PolicyCheck } from "./backend";
import type { DemoKeyBundle } from "./accounts";
import {
  addressVal,
  bytes32Val,
  i128VecVal,
  fetchCurrentLedger,
  invokeContract,
  rpcAvailable,
  simulateContract,
  u32VecVal,
  u32Val,
  u64Val,
} from "./invoke";
import { fetchAgreementFromChain } from "./contract-read";

const CONTRACT_ID = process.env.NEXT_PUBLIC_CONTRACT_ID;
const XLM_SAC = process.env.NEXT_PUBLIC_XLM_SAC_ADDRESS;

const STROOPS = 10_000_000n;

function scopeHashDemo(): Uint8Array {
  return new Uint8Array(32).fill(0xab);
}

function proofHashDemo(n = 1): Uint8Array {
  const b = new Uint8Array(32);
  b.fill(n);
  return b;
}

export async function sorobanReachable(): Promise<boolean> {
  if (!CONTRACT_ID || !XLM_SAC) return false;
  return rpcAvailable();
}

export class SorobanBackend implements EscrowBackend {
  readonly name = "soroban" as const;

  constructor(private readonly keys: DemoKeyBundle) {}

  private contract(): string {
    if (!CONTRACT_ID) throw new Error("NEXT_PUBLIC_CONTRACT_ID is not configured");
    return CONTRACT_ID;
  }

  private token(): string {
    if (!XLM_SAC) throw new Error("NEXT_PUBLIC_XLM_SAC_ADDRESS is not configured");
    return XLM_SAC;
  }

  private secret(role: keyof DemoKeyBundle["secrets"]): string {
    return this.keys.secrets[role];
  }

  async createDemoAgreement(
    input: Parameters<EscrowBackend["createDemoAgreement"]>[0],
  ): Promise<{ agreementId: string; txHash?: string; dueLedgers: number[] }> {
    const amounts = [10n * STROOPS, 5n * STROOPS];
    const profile = input.dueProfile ?? "standard";
    const seq = await fetchCurrentLedger();
    const timeoutHeadroom = Number(process.env.NEXT_PUBLIC_TIMEOUT_SETUP_HEADROOM ?? "45");
    const dues =
      profile === "timeout"
        ? [seq + 1_000_000, seq + timeoutHeadroom]
        : [seq + 1_000_000, seq + 1_000_000];
    void input.dueLedgers;
    const { txHash, result } = await invokeContract<bigint>({
      contractId: this.contract(),
      method: "create_agreement",
      args: [
        addressVal(this.keys.provider),
        addressVal(this.keys.client),
        addressVal(this.keys.agent),
        addressVal(this.keys.arbiter),
        addressVal(this.token()),
        bytes32Val(scopeHashDemo()),
        i128VecVal(amounts),
        u32VecVal(dues),
      ],
      signerSecret: this.secret("provider"),
    });
    return { agreementId: String(result ?? 1), txHash, dueLedgers: dues };
  }

  async acceptAgreement(id: string, _client: string, scopeHash: string): Promise<{ txHash?: string }> {
    const hash =
      scopeHash.length >= 64 ? scopeHash : Array.from(scopeHashDemo()).map((b) => b.toString(16).padStart(2, "0")).join("");
    const { txHash } = await invokeContract({
      contractId: this.contract(),
      method: "accept_agreement",
      args: [u64Val(BigInt(id)), addressVal(this.keys.client), bytes32Val(hash)],
      signerSecret: this.secret("client"),
    });
    return { txHash };
  }

  async fundMilestone(id: string, index: number): Promise<{ txHash?: string }> {
    const { txHash } = await invokeContract({
      contractId: this.contract(),
      method: "fund_milestone",
      args: [u64Val(BigInt(id)), u32Val(index)],
      signerSecret: this.secret("client"),
    });
    return { txHash };
  }

  async submitProof(id: string, index: number, proofHash: string): Promise<{ txHash?: string }> {
    const { txHash } = await invokeContract({
      contractId: this.contract(),
      method: "submit_proof",
      args: [
        u64Val(BigInt(id)),
        u32Val(index),
        bytes32Val(proofHash.padStart(64, "0")),
        addressVal(this.keys.agent),
      ],
      signerSecret: this.secret("agent"),
    });
    return { txHash };
  }

  async checkPolicy(id: string, index: number): Promise<PolicyCheck> {
    try {
      const raw = await simulateContract<{ passed: boolean; reason_code: number }>({
        contractId: this.contract(),
        method: "check_policy",
        args: [u64Val(BigInt(id)), u32Val(index)],
        sourcePublicKey: this.keys.client,
      });
      return mapPolicy(raw);
    } catch (e) {
      return {
        passed: false,
        reasonCode: 10,
        reasons: [e instanceof Error ? e.message : "Policy simulation failed"],
        checks: failedChecks(),
      };
    }
  }

  async releaseMilestone(id: string, index: number): Promise<{ txHash?: string }> {
    const { txHash } = await invokeContract({
      contractId: this.contract(),
      method: "release_milestone",
      args: [u64Val(BigInt(id)), u32Val(index)],
      signerSecret: this.secret("client"),
    });
    return { txHash };
  }

  async refundMilestone(id: string, index: number): Promise<{ txHash?: string }> {
    const { txHash } = await invokeContract({
      contractId: this.contract(),
      method: "refund_milestone",
      args: [u64Val(BigInt(id)), u32Val(index), addressVal(this.keys.client)],
      signerSecret: this.secret("client"),
    });
    return { txHash };
  }

  async openDispute(id: string, index: number, reasonHash: string): Promise<{ txHash?: string }> {
    const { txHash } = await invokeContract({
      contractId: this.contract(),
      method: "open_dispute",
      args: [
        u64Val(BigInt(id)),
        u32Val(index),
        bytes32Val(reasonHash.padStart(64, "0")),
        addressVal(this.keys.client),
      ],
      signerSecret: this.secret("client"),
    });
    return { txHash };
  }

  async resolveDispute(id: string, index: number, providerBps: number): Promise<{ txHash?: string }> {
    const { txHash } = await invokeContract({
      contractId: this.contract(),
      method: "resolve_dispute",
      args: [u64Val(BigInt(id)), u32Val(index), u32Val(providerBps), addressVal(this.keys.arbiter)],
      signerSecret: this.secret("arbiter"),
    });
    return { txHash };
  }

  async getAgreement(id: string): Promise<AgreementView> {
    const view = await fetchAgreementFromChain(this.contract(), id);
    if (!view) throw new Error("Agreement not found on-chain");
    return view;
  }
}

function mapPolicy(raw: { passed: boolean; reason_code: number }): PolicyCheck {
  if (raw.passed) {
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
  return {
    passed: false,
    reasonCode: raw.reason_code,
    reasons: [policyReason(raw.reason_code)],
    checks: failedChecks(raw.reason_code),
  };
}

function failedChecks(code?: number) {
  return [
    { id: "funded", label: "Milestone funded", ok: code !== 6 && code !== 9 },
    { id: "proof", label: "Proof hash on-chain", ok: code !== 9 },
    { id: "order", label: "Prior milestones complete", ok: code !== 15 },
    { id: "dispute", label: "Not in dispute", ok: code !== 13 },
    { id: "due", label: "Due date rules satisfied", ok: code !== 6 },
  ];
}

function policyReason(code: number): string {
  const map: Record<number, string> = {
    6: "Invalid milestone state or past due — release blocked",
    9: "Proof missing",
    10: "Policy rejected",
    13: "Milestone is disputed",
    15: "Prior milestones not complete",
  };
  return map[code] ?? `Policy failed (code ${code})`;
}

export { proofHashDemo, scopeHashDemo, STROOPS };