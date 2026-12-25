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