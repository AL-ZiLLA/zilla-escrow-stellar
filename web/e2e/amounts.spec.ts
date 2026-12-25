import { test } from "@playwright/test";
import assert from "node:assert/strict";
import { allocation, formatXlm } from "../components/workspace/amounts";

test("whole XLM retains integer zeros", () => {
  for (const [raw, expected] of [
    ["10", "10"],
    ["10.0000000", "10"],
    ["100", "100"],
    ["0", "0"],
    ["0.0000001", "0.0000001"],
  ]) {
    assert.equal(formatXlm(raw), expected + " XLM");
  }
});
test("arbiter payout matches the integer split and returns the remainder", () => {
  assert.deepEqual(allocation("5.0000000", 6000), {
    provider: "3 XLM",
    client: "2 XLM",
  });
  assert.deepEqual(allocation("7.0000001", 2500), {
    provider: "1.75 XLM",
    client: "5.2500001 XLM",
  });
  assert.equal(allocation("5", 10001), null);
});
