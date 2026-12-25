import { expect, test } from "@playwright/test";

for (const [width, height] of [
  [1672, 941],
  [1291, 720],
  [390, 844],
  [320, 780],
]) {
  test("Design lock at " + width + " × " + height, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole("heading", { name: /AI delivers/ })).toHaveCSS(
      "font-weight",
      "800",
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    if (width > 1024) {
      await expect(
        page.getByRole("link", { name: /View 8 transactions/ }),
      ).toBeInViewport({ ratio: 1 });
    }
    await page.getByRole("link", { name: /Inspect agreement/ }).click();
    await expect(
      page.getByRole("heading", { name: "Agreement #11", level: 1 }),
    ).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const receipts = page
      .getByRole("region", { name: "Transaction receipts" })
      .getByRole("listitem");
    await expect(receipts).toHaveCount(8);
    if (width > 1024) {
      await expect(receipts.last()).toBeInViewport({ ratio: 1 });
      await expect(page.getByText("3 XLM", { exact: true })).toBeInViewport({
        ratio: 1,
      });
      await expect(
        page.getByText("Agreement #11", { exact: true }),
      ).toBeInViewport({ ratio: 1 });
    } else {
      await expect(
        page.getByRole("button", { name: "Copy link" }),
      ).toBeInViewport({ ratio: 1 });
      await page.getByRole("button", { name: "Menu" }).click();
      await expect(page.getByRole("link", { name: "Verify" })).toBeVisible();
    }
  });
}
