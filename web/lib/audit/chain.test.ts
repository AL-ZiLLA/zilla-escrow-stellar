import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  advanceAuditHead,
  payloadAmount,
  verifyChainLinks,
  type ChainEventInput,
} from "./chain";

describe("audit chain", () => {
  it("verifies a valid chain and rejects tampering", async () => {
    const agreementId = 1n;
    const amount = 100_000_000n;
    const events: ChainEventInput[] = [
      { action: "created", agreementId, index: 0 },
      {
        action: "funded",
        agreementId,
        index: 0,
        payload: payloadAmount(amount),
      },
    ];

    let head = "0".repeat(64);
    const rows: Array<{ chainHash?: string; chainInput: ChainEventInput }> = [];
    let seq = 0;
    for (const input of events) {
      seq += 1;
      const chainHash = await advanceAuditHead({
        prevHeadHex: head,
        seq,
        action: input.action,
        agreementId: input.agreementId,
        index: input.index,
        payload: input.payload,
      });
      rows.unshift({
        chainHash,
        chainInput: input,
      });
      head = chainHash;
    }

    const valid = await verifyChainLinks(rows);
    assert.equal(valid, true);

    const tampered = rows.map((r, i) =>
      i === 0 ? { ...r, chainHash: "f".repeat(64) } : r,
    );
    const invalid = await verifyChainLinks(tampered);
    assert.equal(invalid, false);
  });
});