import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createRunCoordinator } from "./run-coordinator";

describe("createRunCoordinator", () => {
  it("invalidates stale run ids after beginRun", () => {
    const coord = createRunCoordinator();
    const first = coord.beginRun();
    assert.equal(coord.isCurrent(first), true);
    const second = coord.beginRun();
    assert.equal(coord.isCurrent(first), false);
    assert.equal(coord.isCurrent(second), true);
  });
});