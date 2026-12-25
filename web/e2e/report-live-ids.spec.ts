import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/** One-off reporter: standard + timeout agreement IDs from a live run (for QA handoff). */
test.describe.configure({ mode: "serial" });

test("record fresh standard and timeout agreement ids", async ({ page }) => {
  test.setTimeout(540_000);
  const out: {
    standardAgreementId: string;
    standardPermalink: string;
    timeoutAgreementId: string;
    timeoutPermalink: string;
    recordedAt: string;
  } = {
    standardAgreementId: "",
    standardPermalink: "",
    timeoutAgreementId: "",
    timeoutPermalink: "",
    recordedAt: new Date().toISOString(),
  };

  await page.goto("/demo");
  await page.getByRole("button", { name: /Run Testnet demo/i }).click();
  await page.getByText(/Demo complete/i).waitFor({ timeout: 150_000 });
  const standard = (await page.getByTestId("agreement-id").textContent())?.trim() ?? "";
  out.standardAgreementId = standard;
  const base = "http://127.0.0.1:3000";
  out.standardPermalink = `${base}/escrow/${standard}`;

  await page.getByRole("button", { name: /Show timeout refund once/i }).click();
  await expect(page.locator('div[aria-live="polite"]').filter({ hasText: /^Refunded\./ })).toHaveText(
    "Refunded. 5 XLM returned to client.", { timeout: 360_000 },
  );
  const timeout = (await page.getByTestId("agreement-id").textContent())?.trim() ?? "";
  out.timeoutAgreementId = timeout;
  out.timeoutPermalink = `${base}/escrow/${timeout}`;

  const report = {
    ...out,
  };

  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  fs.writeFileSync(path.join("/opt/cursor/artifacts", "live-e2e-agreements.json"), JSON.stringify(report, null, 2));
});