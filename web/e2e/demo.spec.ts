import { test, expect } from "@playwright/test";

test("landing loads with testnet label", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("header")).toContainText(/testnet/i);
  await expect(page.getByRole("link", { name: /Run the demo/i })).toBeVisible();
});

test("demo page shows workspace controls", async ({ page }) => {
  await page.goto("/demo");
  await expect(page.getByRole("heading", { name: /Agreement & milestones/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /One-click demo|Retry demo/i })).toBeVisible();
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