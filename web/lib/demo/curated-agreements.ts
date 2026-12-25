import type { AgreementView, AuditEvent } from "@/lib/stellar/backend";
import { CONTRACT_ID } from "@/lib/design/tokens";

/** Soroban testnet events for Agreement #11 @ contract CBXIHFK… (ledgers 6425943–6425950). */
export const AGREEMENT_11_CHAIN_EVENTS = [
  { action: "created", txHash: "cfbb1097e20046acd90ececdd9c2e811cf469435dbf8112385b863f7728e70dd", ledger: 6425943 },
  { action: "accepted", txHash: "20edd7a39dc35b9f8c85240859d4281085b224e68f528cadd95adc219adf8780", ledger: 6425944 },
  { action: "funded", milestoneIndex: 0, txHash: "4e106b9ac85b1d30e6fbe88bb969116ee47c59024f43d5df9480286a14b03594", ledger: 6425945 },
  { action: "proof", milestoneIndex: 0, txHash: "2519dd4c2bebf9ef4c6cd2bd72b4c9c21869f204208ff697c55db6e5f261cdd0", ledger: 6425946 },
  { action: "released", milestoneIndex: 0, txHash: "0aca92cc73c63870418dead1765f4429951066025ebc03a393700e1a95cc9737", ledger: 6425947 },
  { action: "funded", milestoneIndex: 1, txHash: "a9ff9fb3a388056ca5b60efc0d94c036fbd6de26320bb44b247578e14d034805", ledger: 6425948 },
  { action: "disputed", milestoneIndex: 1, txHash: "2d83609ff20fa0f42ec17f1cc357018acac4362a1ccde818be0185e036ba3097", ledger: 6425949 },
  { action: "resolved", milestoneIndex: 1, txHash: "7dc5c0a322427dd274f80f6f04053f26791c3c59bb072e0d3563fa54e5be2fe9", ledger: 6425950 },
] as const;

const LABEL_FOR_DISPLAY: Record<string, string> = {
  resolved: "Dispute resolved",
  disputed: "Dispute opened",
  funded_m1: "Milestone 1 funded",
  funded_m2: "Milestone 2 funded",
  released: "Payment released",
  proof: "Proof submitted",
  accepted: "Scope accepted",
  created: "Agreement created",
};

function rowActionLabel(action: string, milestoneIndex?: number): string {
  if (action === "funded" && milestoneIndex === 1) return LABEL_FOR_DISPLAY.funded_m2!;
  if (action === "funded" && milestoneIndex === 0) return LABEL_FOR_DISPLAY.funded_m1!;
  return LABEL_FOR_DISPLAY[action] ?? action;
}

/** Newest-first audit rows for Agreement #11 (verified Testnet tx hashes). */
export function curatedAgreement11Events(): AuditEvent[] {
  const rows = [...AGREEMENT_11_CHAIN_EVENTS].reverse();
  return rows.map((r, i) => ({
    id: String(rows.length - i),
    at: new Date().toISOString(),
    action: r.action,
    milestoneIndex: "milestoneIndex" in r ? r.milestoneIndex : undefined,
    txHash: r.txHash,
    simulated: false,
    detail: `${rowActionLabel(r.action, "milestoneIndex" in r ? r.milestoneIndex : undefined)} · ledger ${r.ledger}`,
  }));
}

export const AGREEMENT_11_VERIFIED_TX = {
  m1Release: "0aca92cc73c63870418dead1765f4429951066025ebc03a393700e1a95cc9737",
  m2Resolve: "7dc5c0a322427dd274f80f6f04053f26791c3c59bb072e0d3563fa54e5be2fe9",
} as const;

export const ILLUSTRATIVE_MILESTONE_TITLES = ["Data export", "Analysis report"] as const;

export function curatedAgreement11View(): AgreementView {
  return {
    id: "11",
    provider: "G…",
    client: "G…",
    agent: "G…",
    arbiter: "G…",
    milestones: [
      {
        index: 0,
        amount: "10.0000000",
        status: "released",
        dueLedger: 7425942,
        proofHash: "0101010101010101010101010101010101010101010101010101010101010101",
      },
      {
        index: 1,
        amount: "5.0000000",
        status: "resolved",
        dueLedger: 6425945,
        providerBps: 6000,
      },
    ],
    auditHead: "a4ddf7f3afdd82e1ad75c238cda901708f510f388809da6abdd4621f97754468",
    eventSeq: 8,
  };
}

export function agreement11CuratedMeta() {
  return { contractId: CONTRACT_ID, agreementId: "11", eventCount: 8 };
}