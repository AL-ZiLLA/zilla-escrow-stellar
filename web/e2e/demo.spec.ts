import { test, expect } from "@playwright/test";

test("landing loads with testnet label", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("header")).toContainText(/testnet/i);
  await expect(page.getByRole("link", { name: /Run the demo/i })).toBeVisible();
});

test("default demo completes with verified audit chain", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/demo");
  await page.getByRole("button", { name: /One-click demo|Retry demo/i }).click();
  await expect(page.getByText(/Demo complete/i)).toBeVisible({ timeout: 150_000 });
  await expect(page.getByText(/audit chain verified/i)).toBeVisible();
  await expect(page.getByText(/Simulated demo — not on-chain/i).first()).toBeVisible();
  await expect(page.getByText(/NEXT_PUBLIC_CONTRACT_ID is not configured/i)).toHaveCount(0);
});

test("auto-run demo route completes", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/demo?run=auto");
  await expect(page.getByText(/Demo complete/i)).toBeVisible({ timeout: 150_000 });
});

test("policy FAIL demo disables release", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/demo");
  await page.getByRole("button", { name: /One-click demo|Retry demo/i }).click();
  await expect(page.getByText(/Demo complete/i)).toBeVisible({ timeout: 150_000 });
  await page.getByRole("button", { name: /Show policy FAIL/i }).click();
  await expect(page.getByText(/Policy FAIL demo/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /Release \(policy\)/i })).toBeDisabled();
});

test("escrow read-only reflects demo session", async ({ page, request }) => {
  test.setTimeout(180_000);
  await page.goto("/demo");
  await page.getByRole("button", { name: /One-click demo|Retry demo/i }).click();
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
  await expect(page.getByText(agreement.provider)).toBeVisible();
  await expect(page.getByText(/released/i).first()).toBeVisible();
  await expect(page.getByText(/Simulated demo — not on-chain/i).first()).toBeVisible();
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
  await expect(page.getByTestId("escrow-on-chain")).toBeVisible();
  const milestones = page.getByTestId("escrow-milestones");
  await expect(milestones.getByText("Released").first()).toBeVisible();
  await expect(milestones.getByText("Resolved").first()).toBeVisible();
  await expect(page.getByTestId("escrow-audit-head")).toContainText(/[0-9a-f]{64}/i);
  await expect(page.getByText(/On-chain audit state/i)).toBeVisible();
});

test("timeout refund demo updates milestone after main flow", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/demo");
  await page.getByRole("button", { name: /One-click demo|Retry demo/i }).click();
  await expect(page.getByText(/Demo complete/i)).toBeVisible({ timeout: 150_000 });
  await page.getByRole("button", { name: /Show timeout refund/i }).click();
  await expect(page.getByText("Refunded").first()).toBeVisible({ timeout: 120_000 });
});

test.describe("mobile layout", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("action buttons visible with collapsed audit sheet", async ({ page }) => {
    await page.goto("/demo");
    const demoBtn = page.getByRole("button", { name: /One-click demo|Retry demo/i });
    await expect(demoBtn).toBeVisible();
    const auditToggle = page.getByRole("button", { name: /Audit trail \(\d+\)/i });
    await expect(auditToggle).toBeVisible();
    await expect(auditToggle).toHaveAttribute("aria-expanded", "false");
    const demoBox = await demoBtn.boundingBox();
    const auditBox = await auditToggle.boundingBox();
    expect(demoBox).toBeTruthy();
    expect(auditBox).toBeTruthy();
    expect(demoBox!.y + demoBox!.height).toBeLessThanOrEqual(auditBox!.y + 4);
  });
});