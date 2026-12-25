import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { AgreementView } from "@/lib/stellar/backend";
import { agreementFinancials } from "./escrow-metrics";

function agreement(partial: Partial<AgreementView> & Pick<AgreementView, "milestones">): AgreementView {
  return {
    id: "t",
    provider: "G",
    client: "G",
    agent: "G",
    arbiter: "G",
    ...partial,
  };
}

describe("agreementFinancials providerBps", () => {
  it("uses exact integer split for 2500 bps on 8 XLM", () => {
    const view = agreement({
      milestones: [
        { index: 0, amount: "8", status: "resolved", dueLedger: 0, providerBps: 2500 },
      ],
    });
    const fin = agreementFinancials(view);
    assert.equal(fin.providerNum, 2);
    assert.equal(fin.clientNum, 6);
    assert.equal(fin.heldNum, 0);
    assert.equal(fin.splitVerified, true);
  });

  it("marks split unverified when resolved without providerBps", () => {
    const view = agreement({
      milestones: [{ index: 0, amount: "5", status: "resolved", dueLedger: 0 }],
    });
    const fin = agreementFinancials(view);
    assert.equal(fin.splitVerified, false);
    assert.equal(fin.providerNum, 0);
    assert.equal(fin.clientNum, 0);
  });
});