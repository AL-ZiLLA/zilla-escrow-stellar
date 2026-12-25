import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CONTRACT_ID } from "@/lib/design/tokens";
import { resolveProofTxHash } from "./proof-link";

const AGREEMENT_11_PROOF = "2519dd4c2bebf9ef4c6cd2bd72b4c9c21869f204208ff697c55db6e5f261cdd0";

describe("resolveProofTxHash", () => {
  it("returns curated #11 proof only for agreement 11", () => {
    const hash = resolveProofTxHash({
      contractId: CONTRACT_ID,
      agreementId: "11",
      events: [],
    });
    assert.equal(hash, AGREEMENT_11_PROOF);
  });

  it("never returns #11 proof for other agreement ids", () => {
    for (const id of ["52", "61", "62", "63"]) {
      const hash = resolveProofTxHash({
        contractId: CONTRACT_ID,
        agreementId: id,
        events: [],
      });
      assert.equal(hash, undefined);
    }
  });

  it("prefers session events over curated", () => {
    const hash = resolveProofTxHash({
      contractId: CONTRACT_ID,
      agreementId: "11",
      events: [
        {
          id: "1",
          at: new Date().toISOString(),
          action: "proof",
          milestoneIndex: 0,
          txHash: "abcd".repeat(16),
        },
      ],
    });
    assert.equal(hash, "abcd".repeat(16));
  });
});