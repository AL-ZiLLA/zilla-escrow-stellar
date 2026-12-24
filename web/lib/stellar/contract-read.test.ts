import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { fetchAgreementFromChain, parseBytesN32, parseStatus } from "./contract-read";

describe("parseStatus", () => {
  it("maps numeric enum indices", () => {
    assert.equal(parseStatus(0), "created");
    assert.equal(parseStatus(4), "released");
    assert.equal(parseStatus(7), "resolved");
  });

  it("maps tag objects", () => {
    assert.equal(parseStatus({ tag: 3 }), "proof_submitted");
    assert.equal(parseStatus({ tag: "Released" }), "released");
  });

  it("maps Soroban tuple arrays and symbol strings", () => {
    assert.equal(parseStatus(["Released"]), "released");
    assert.equal(parseStatus(["Resolved"]), "resolved");
    assert.equal(parseStatus("ProofSubmitted"), "proof_submitted");
    assert.equal(parseStatus("funded"), "funded");
  });

  it("defaults unknown values to created", () => {
    assert.equal(parseStatus(null), "created");
    assert.equal(parseStatus({}), "created");
    assert.equal(parseStatus(99), "created");
  });
});

describe("parseBytesN32", () => {
  it("converts indexed byte maps from scValToNative", () => {
    const raw: Record<string, number> = { 0: 231, 1: 164, 31: 178 };
    for (let i = 2; i < 31; i++) raw[String(i)] = i;
    const hex = parseBytesN32(raw);
    assert.ok(hex);
    assert.equal(hex!.length, 64);
    assert.equal(hex!.slice(0, 4), "e7a4");
  });
});

describe("fetchAgreementFromChain", () => {
  it("decodes agreement #1 milestone statuses on live testnet when configured", async () => {
    const contractId =
      process.env.NEXT_PUBLIC_CONTRACT_ID?.trim() ||
      "CBXIHFKTPZWGFSUGIIBSSMGZA22KA5M62JIPPZHQSF6NPBZEVEETRODW";
    const agreement = await fetchAgreementFromChain(contractId, "1");
    if (!agreement) {
      return;
    }
    assert.equal(agreement.milestones[0]!.status, "released");
    assert.equal(agreement.milestones[1]!.status, "resolved");
    assert.ok(agreement.auditHead && agreement.auditHead.length === 64);
    assert.ok((agreement.eventSeq ?? 0) >= 1);
  });
});