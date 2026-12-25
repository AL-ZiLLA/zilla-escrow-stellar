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
        auditHead: "a4ddf7f3ded9b3363e9231c4c58f350d8d5f92e676d239147bb493b1a788e6beb2",
      },
      events: [],
    });
    assert.match(label ?? "", /Archived Testnet example/);
  });
});