import type { AgreementView } from "@/lib/stellar/backend";

/** Verified explorer anchors for Agreement #11 (stored example). */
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
        dueLedger: 0,
        proofHash: "0101010101010101010101010101010101010101010101010101010101010101",
      },
      {
        index: 1,
        amount: "5.0000000",
        status: "resolved",
        dueLedger: 0,
      },
    ],
    auditHead: "a4ddf7f3ded9b3363e9231c4c58f350d8d5f92e676d239147bb493b1a788e6beb2",
    eventSeq: 8,
  };
}