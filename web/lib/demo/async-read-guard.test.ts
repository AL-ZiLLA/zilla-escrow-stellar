import { waitForLedgerPastDue } from "../stellar/invoke";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createRunCoordinator } from "./run-coordinator";

describe("stale async read guard", () => {
  it("drops late responses when a newer run started", async () => {
    const coord = createRunCoordinator();
    const runA = coord.beginRun();
    const results: string[] = [];

    const slowRead = (forRun: number, label: string) =>
      new Promise<void>((resolve) => {
        setTimeout(() => {
          if (coord.isCurrent(forRun)) results.push(label);
          resolve();
        }, 20);
      });

    await Promise.all([slowRead(runA, "stale-if-retired")]);
    assert.deepEqual(results, ["stale-if-retired"]);

    const runB = coord.beginRun();
    await slowRead(runA, "must-drop");
    await slowRead(runB, "kept");
    assert.deepEqual(results, ["stale-if-retired", "kept"]);
  });
});

it("a read from the same agreement cannot overwrite a newer receipt", () => {
  const reads = createRunCoordinator();
  const before = reads.beginRun();
  const latest = reads.beginRun();
  assert.equal(reads.isCurrent(before), false);
  assert.equal(reads.isCurrent(latest), true);
});

it("a stalled ledger at the exact deadline never permits a refund", async (t) => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"] });
  const observations: number[] = [];
  const result = waitForLedgerPastDue(100, 5000, seq => {
    observations.push(seq);
    return true;
  }, async () => 100);
  const check = assert.rejects(result, /did not pass due/);
  await Promise.resolve();
  t.mock.timers.tick(5000);
  await check;
  assert.deepEqual(observations, [100]);
});

it("a confirmed ledger past due permits the next step", async () => {
  await waitForLedgerPastDue(100, 5000, undefined, async () => 101);
});
