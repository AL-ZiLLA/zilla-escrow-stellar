import { test, expect } from "@playwright/test";

test.describe.configure({ mode: "serial" });

test("landing loads with testnet label", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("header")).toContainText(/Stellar Testnet/i);
  await expect(page.getByRole("link", { name: /Run Testnet demo/i })).toBeVisible();
  await expect(page.getByText(/AI delivers/i)).toBeVisible();
  const vault = page.getByTestId("vault-craft");
  await expect(vault).toBeVisible();
  const box = await vault.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(80);
  const receipt = page.getByText(/Agreement #11/);
  await expect(receipt).toBeVisible();
});

test("escrow 11 shows eight verified receipts", async ({ page }) => {
  await page.goto("/escrow/11");
  await expect(page.getByText(/8 confirmed/i)).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: /Dispute resolved/ })).toBeVisible();
  await expect(page.getByText(/7dc5c0/i)).toBeVisible();
});

test("default demo completes with confirmed receipts", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/demo");
  await page.getByRole("button", { name: /Run Testnet demo/i }).click();
  await expect(page.getByText(/Demo complete/i)).toBeVisible({ timeout: 150_000 });
  await expect(
    page.getByRole("status").filter({ hasText: /Testnet receipts confirmed/i }),
  ).toBeVisible();
});

test("auto-run demo route completes", async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto("/demo?run=auto");
  await expect(page.getByText(/Demo complete/i)).toBeVisible({ timeout: 240_000 });
});

test("simulated missing-proof example disables release", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/demo");
  await page.getByRole("button", { name: /Run Testnet demo/i }).click();
  await expect(page.getByText(/Demo complete/i)).toBeVisible({ timeout: 150_000 });
  const agreementBefore = await page.getByTestId("agreement-id").textContent();
  await page.getByRole("button", { name: /Simulated missing-proof example/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("button", { name: /Release \(policy\)/i })).toHaveCount(0);
  await page.getByRole("button", { name: /Back to live receipts/i }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByTestId("agreement-id")).toHaveText(agreementBefore ?? "");
});

const AGREEMENT_11_PROOF = "2519dd4c2bebf9ef4c6cd2bd72b4c9c21869f204208ff697c55db6e5f261cdd0";

for (const id of ["61", "62", "63"]) {
  test(`escrow ${id} never links Agreement #11 proof tx`, async ({ page }) => {
    await page.goto(`/escrow/${id}`);
    await expect(page.getByRole("heading", { name: new RegExp(`Agreement #${id}`) })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.locator(`a[href*="${AGREEMENT_11_PROOF}"]`)).toHaveCount(0);
  });
}

test("escrow 11 retains curated proof link", async ({ page }) => {
  await page.goto("/escrow/11");
  const proofLinks = page.locator(`a[href*="${AGREEMENT_11_PROOF.slice(0, 8)}"]`);
  await expect(proofLinks.first()).toBeVisible();
  await expect(proofLinks).not.toHaveCount(0);
});

test("escrow read-only reflects demo session", async ({ page, request }) => {
  test.setTimeout(180_000);
  await page.goto("/demo");
  await page.getByRole("button", { name: /Run Testnet demo/i }).click();
  await expect(page.getByText(/Demo complete/i)).toBeVisible({ timeout: 150_000 });
  const agreementId = await page.getByTestId("agreement-id").textContent();
  expect(agreementId).toMatch(/^\d+$/);
  const res = await request.get(`/api/agreement/${agreementId}`);
  expect(res.ok()).toBeTruthy();
  const agreement = (await res.json()) as {
    provider: string;
    milestones: Array<{ status: string }>;
  };
  expect(agreement.provider).toMatch(/^G[A-Z0-9]{55}$/);
  expect(agreement.provider).not.toContain("PLACEHOLDER");
  expect(agreement.milestones.some((m) => m.status === "released")).toBeTruthy();
  await page.goto(`/escrow/${agreementId}`);
  await expect(page.getByRole("heading", { name: new RegExp(`Agreement #${agreementId}`) })).toBeVisible();
  await expect(page.getByText(/Released/i).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /Transaction receipts/i })).toBeVisible();
});

test("health endpoint reports testnet", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  expect(body.network).toBe("testnet");
});

test("verify page loads", async ({ page }) => {
  await page.goto("/verify");
  await expect(page.getByRole("heading", { name: /Verify deployment/i })).toBeVisible();
});

test("verify page shows live testnet deployment metadata", async ({ page }) => {
  await page.goto("/verify");
  const contractId = page.getByTestId("verify-contract-id");
  await expect(contractId).toContainText("CBXIHFKTPZWGFSUGIIBSSMGZA22KA5M62JIPPZHQSF6NPBZEVEETRODW");
  await expect(contractId.getByRole("link")).toHaveAttribute(
    "href",
    /stellar\.expert\/explorer\/testnet\/contract\/CBXIHFK/,
  );
  await expect(page.getByText(/Pending — run \.\/scripts\/deploy-testnet/i)).toHaveCount(0);
  await expect(page.getByTestId("verify-deploy-tx").getByRole("link")).toHaveAttribute(
    "href",
    /stellar\.expert\/explorer\/testnet\/tx\/15b0889510f5f81b44e807c3878f572d7574711dbebc52a7636a97cd90f154c6/,
  );
  await expect(page.getByTestId("verify-init-tx").getByRole("link")).toHaveAttribute(
    "href",
    /ebcd6e95a9853fd43d0e3108fdfb509d88d9e583372e5a84effcb65900562da3/,
  );
});

test("escrow read-only shows on-chain milestone statuses for agreement 1", async ({ page }) => {
  await page.goto("/escrow/1");
  await expect(page.getByText(/Contract head read/i).first()).toBeVisible();
  await expect(page.getByText(/Released/i).first()).toBeVisible();
  await expect(page.getByText(/Resolved/i).first()).toBeVisible();
});

test("timeout refund demo updates milestone after main flow", async ({ page }) => {
  test.setTimeout(480_000);
  await page.goto("/demo");
  await page.getByRole("button", { name: /Run Testnet demo/i }).click();
  await expect(page.getByText(/Demo complete/i)).toBeVisible({ timeout: 150_000 });
  await page.getByRole("button", { name: /Show timeout refund once/i }).click();
  await expect(page.locator('div[aria-live="polite"]').filter({ hasText: /^Refunded\./ })).toHaveText("Refunded. 5 XLM returned to client.", {
    timeout: 360_000,
  });
  await expect(page.getByTestId("timeout-ledger-watch")).toContainText(/Refund at \d+/);
});

test.describe("mobile layout", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("home and verify fit viewport width", async ({ page }) => {
    await page.goto("/");
    let w = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(w).toBeTruthy();
    await page.goto("/verify");
    w = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(w).toBeTruthy();
  });

  test("demo primary action visible", async ({ page }) => {
    await page.goto("/demo");
    const demoBtn = page.getByRole("button", { name: /Run Testnet demo/i });
    await expect(demoBtn).toBeVisible();
  });
});