import type { AgreementView, MilestoneStatus } from "./backend";
import { hexFromBytes } from "@/lib/audit/chain";
import { simulateContract, u64Val } from "./invoke";

const STATUS_BY_INDEX: Record<number, MilestoneStatus> = {
  0: "created",
  1: "accepted",
  2: "funded",
  3: "proof_submitted",
  4: "released",
  5: "refunded",
  6: "disputed",
  7: "resolved",
};

const STATUS_BY_SYMBOL: Record<string, MilestoneStatus> = {
  Created: "created",
  Accepted: "accepted",
  Funded: "funded",
  ProofSubmitted: "proof_submitted",
  Released: "released",
  Refunded: "refunded",
  Disputed: "disputed",
  Resolved: "resolved",
};

const STATUS_BY_SNAKE: Record<string, MilestoneStatus> = {
  created: "created",
  accepted: "accepted",
  funded: "funded",
  proof_submitted: "proof_submitted",
  released: "released",
  refunded: "refunded",
  disputed: "disputed",
  resolved: "resolved",
};

export function parseStatus(raw: unknown): MilestoneStatus {
  if (typeof raw === "number" && Number.isInteger(raw)) {
    return STATUS_BY_INDEX[raw] ?? "created";
  }
  if (typeof raw === "string") {
    if (STATUS_BY_SNAKE[raw]) return STATUS_BY_SNAKE[raw]!;
    if (STATUS_BY_SYMBOL[raw]) return STATUS_BY_SYMBOL[raw]!;
    const lower = raw.toLowerCase();
    if (STATUS_BY_SNAKE[lower]) return STATUS_BY_SNAKE[lower]!;
  }
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if ("tag" in obj) {
      const tag = obj.tag;
      if (typeof tag === "number") return STATUS_BY_INDEX[tag] ?? "created";
      if (typeof tag === "string") {
        if (STATUS_BY_SYMBOL[tag]) return STATUS_BY_SYMBOL[tag]!;
        if (STATUS_BY_SNAKE[tag]) return STATUS_BY_SNAKE[tag]!;
      }
    }
    if (Array.isArray(raw)) {
      const [first] = raw as unknown[];
      if (first !== undefined) return parseStatus(first);
    }
  }
  return "created";
}

export function parseBytesN32(raw: unknown): string | undefined {
  if (raw instanceof Uint8Array) {
    return raw.length ? hexFromBytes(raw) : undefined;
  }
  if (typeof raw === "string") {
    const clean = raw.replace(/^0x/i, "").trim();
    if (/^[0-9a-fA-F]{64}$/.test(clean)) return clean.toLowerCase();
    return undefined;
  }
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const obj = raw as Record<string, number>;
    const keys = Object.keys(obj)
      .filter((k) => /^\d+$/.test(k))
      .sort((a, b) => Number(a) - Number(b));
    if (keys.length > 0) {
      const bytes = new Uint8Array(keys.map((k) => obj[k]! & 0xff));
      return hexFromBytes(bytes);
    }
  }
  if (Array.isArray(raw)) {
    const bytes = new Uint8Array(raw.map((v) => Number(v) & 0xff));
    return bytes.length ? hexFromBytes(bytes) : undefined;
  }
  return undefined;
}

export async function fetchAgreementFromChain(
  contractId: string,
  id: string,
): Promise<AgreementView | null> {
  try {
    const raw = await simulateContract<Record<string, unknown>>({
      contractId,
      method: "get_agreement",
      args: [u64Val(BigInt(id))],
    });
    if (!raw || typeof raw !== "object") return null;
    const milestones = (raw.milestones as Array<Record<string, unknown>> | undefined) ?? [];
    const auditHead = parseBytesN32(raw.event_head);
    const eventSeq =
      typeof raw.event_seq === "number"
        ? raw.event_seq
        : raw.event_seq !== undefined
          ? Number(raw.event_seq)
          : undefined;
    return {
      id,
      provider: String(raw.provider ?? ""),
      client: String(raw.client ?? ""),
      agent: String(raw.agent ?? ""),
      arbiter: String(raw.arbiter ?? ""),
      auditHead,
      eventSeq,
      milestones: milestones.map((m, index) => ({
        index,
        amount: formatAmount(m.amount),
        status: parseStatus(m.status),
        dueLedger: Number(m.due_ledger ?? 0),
        proofHash: m.proof_hash ? parseBytesN32(m.proof_hash) : undefined,
      })),
    };
  } catch {
    return null;
  }
}

function formatAmount(amount: unknown): string {
  const n = typeof amount === "bigint" ? amount : BigInt(String(amount ?? "0"));
  return (Number(n) / 1e7).toFixed(7);
}