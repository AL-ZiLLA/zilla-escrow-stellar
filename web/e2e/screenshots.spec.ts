import { test } from "@playwright/test";
import path from "node:path";

const OUT = "/opt/cursor/artifacts";

const SHOTS = [
  { name: "home-1672x941.png", url: "/", width: 1672, height: 941 },
  { name: "home-1291x720.png", url: "/", width: 1291, height: 720 },
  { name: "home-390x844.png", url: "/", width: 390, height: 844 },
  { name: "verify-390x844.png", url: "/verify", width: 390, height: 844 },
  { name: "workspace-settled-1672x941.png", url: "/escrow/11", width: 1672, height: 941 },
  { name: "workspace-settled-1291x720.png", url: "/escrow/11", width: 1291, height: 720 },
  { name: "escrow-1-390x844.png", url: "/escrow/11", width: 390, height: 844 },
] as const;

test.describe.configure({ mode: "serial" });

for (const shot of SHOTS) {
  test(`capture ${shot.name}`, async ({ page }) => {
    await page.setViewportSize({ width: shot.width, height: shot.height });
    await page.goto(shot.url);
    await page.addStyleTag({
      content: "nextjs-portal,#devtools-indicator,[data-nextjs-toast]{display:none!important}",
    });
    await page.waitForTimeout(800);
    await page.getByTestId("vault-craft").first().waitFor({ state: "visible", timeout: 15_000 }).catch(() => {});
    await page.screenshot({
      path: path.join(OUT, shot.name),
      fullPage: false,
    });
  });
}