import type { AgreementView, MilestoneStatus } from "./backend";
import { simulateContract, u64Val } from "./invoke";

const STATUS_MAP: Record<number, MilestoneStatus> = {
  0: "created",
  1: "accepted",
  2: "funded",
  3: "proof_submitted",
  4: "released",
  5: "refunded",
  6: "disputed",
  7: "resolved",
};

export async function fetchAgreementFromChain(contractId: string, id: string): Promise<AgreementView | null> {
  try {
    const raw = await simulateContract<Record<string, unknown>>({
      contractId,
      method: "get_agreement",
      args: [u64Val(BigInt(id))],
    });
    if (!raw || typeof raw !== "object") return null;
    const milestones = (raw.milestones as Array<Record<string, unknown>> | undefined) ?? [];
    return {
      id,
      provider: String(raw.provider ?? ""),
      client: String(raw.client ?? ""),
      agent: String(raw.agent ?? ""),
      arbiter: String(raw.arbiter ?? ""),
      auditHead: undefined,
      milestones: milestones.map((m, index) => ({
        index,
        amount: formatAmount(m.amount),
        status: parseStatus(m.status),
        dueLedger: Number(m.due_ledger ?? 0),
        proofHash: m.proof_hash ? String(m.proof_hash) : undefined,
      })),
    };
  } catch {
    return null;
  }
}

function parseStatus(raw: unknown): MilestoneStatus {
  if (typeof raw === "number") return STATUS_MAP[raw] ?? "created";
  if (raw && typeof raw === "object" && "tag" in raw) {
    return STATUS_MAP[Number((raw as { tag: number }).tag)] ?? "created";
  }
  return "created";
}

function formatAmount(amount: unknown): string {
  const n = typeof amount === "bigint" ? amount : BigInt(String(amount ?? "0"));
  return (Number(n) / 1e7).toFixed(7);
}