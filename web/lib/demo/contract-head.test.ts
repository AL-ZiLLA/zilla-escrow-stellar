import { curatedAgreement11View } from "./curated-agreements";
import { isCuratedAgreement11Scope } from "./curated-chain-scope";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolveOnChainEventCount, formatContractHeadLabel } from "./contract-head";

describe("resolveOnChainEventCount", () => {
  it("does not fabricate 8 for unknown agreements", () => {
    assert.equal(
      resolveOnChainEventCount(
        { id: "61", provider: "", client: "", agent: "", arbiter: "", milestones: [] },
        [],
        "61",
      ),
      undefined,
    );
  });

  it("uses archived fallback count for curated #11 with head", () => {
    const n = resolveOnChainEventCount(
      {
        id: "11",
        provider: "",
        client: "",
        agent: "",
        arbiter: "",
        milestones: [],
        auditHead: "a".repeat(64),
      },
      [],
      "11",
    );
    assert.equal(n, 8);
  });
});

describe("formatContractHeadLabel", () => {
  it("labels curated #11 as archived example", () => {
    const label = formatContractHeadLabel({
      fromChain: true,
      illustrative: true,
      agreementId: "11",
      agreement: {
        id: "11",
        provider: "",
        client: "",
        agent: "",
        arbiter: "",
        milestones: [],
        auditHead: "a4ddf7f3afdd82e1ad75c238cda901708f510f388809da6abdd4621f97754468",
      },
      events: [],
    });
    assert.match(label ?? "", /Archived Testnet example/);
  });
});
it("only serves the archive for the original Testnet deployment", () => {
  assert.equal(isCuratedAgreement11Scope({ agreementId: "11", contractId: "OTHER" }), false);
  assert.equal(isCuratedAgreement11Scope({ agreementId: "11", network: "other" }), false);
  const archive = curatedAgreement11View();
  assert.equal(archive.auditHead, "a4ddf7f3afdd82e1ad75c238cda901708f510f388809da6abdd4621f97754468");
  assert.deepEqual(archive.milestones.map(m => m.dueLedger), [7425942, 6425945]);
});
