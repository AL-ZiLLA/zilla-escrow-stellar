import { test, expect } from "@playwright/test";
import { durations, sealMotion, eventCue } from "../components/vault/motion";

test("the glass seats before the lid with no collisions or bounce", () => {
  expect(durations.seal).toBe(3200);
  let last = sealMotion(0);
  expect(last.glass).toBe(0);
  expect(last.lid).toBe(0);
  for (let ms = 10; ms <= durations.seal; ms += 10) {
    const next = sealMotion(ms);
    expect(next.glass).toBeGreaterThanOrEqual(last.glass);
    expect(next.lid).toBeGreaterThanOrEqual(last.lid);
    expect(next.glass).toBeGreaterThanOrEqual(next.lid);
    last = next;
  }
  expect(last).toMatchObject({
    glass: 1,
    lid: 1,
    pull: 0,
    wire: 0,
    light: 0,
    seam: 1,
  });
});
test("a single receipt can never trigger a seal", () => {
  for (const action of [
    "released",
    "resolved",
    "refunded",
    "disputed",
    "funded",
    "proof",
    undefined,
  ])
    expect(eventCue(action)).not.toBe("seal");
});
test("reduced motion shows the final result without an autoplay or replay", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Pause vault animation" }),
  ).toHaveCount(0);
  await page.goto("/escrow/11");
  await expect(page.getByTestId("vault-craft")).toHaveAttribute(
    "data-pose",
    "settled",
  );
  await expect(
    page.getByRole("button", { name: "Replay vault close" }),
  ).toHaveCount(0);
  await expect(page.getByText("8 confirmed")).toBeVisible();
});
test("ambient motion, pause, and a local replay leave the evidence intact", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const canvas = page.getByTestId("vault-craft");
  await expect(canvas).toHaveAttribute("data-render", /webgl|poster/);
  test.skip(
    (await canvas.getAttribute("data-render")) === "poster",
    "WebGL2 unavailable",
  );
  await expect(canvas).toHaveAttribute("data-motion", "ambient");
  await page.getByRole("button", { name: "Pause vault animation" }).click();
  await expect(canvas).toHaveAttribute("data-motion", "idle");
  await page.getByRole("button", { name: "Resume vault animation" }).click();
  await expect(canvas).toHaveAttribute("data-motion", "ambient");
  await page.goto("/escrow/11");
  const links = page
    .getByRole("region", { name: "Transaction receipts" })
    .getByRole("link");
  const hashes = () =>
    links.evaluateAll((nodes) => nodes.map((e) => e.getAttribute("href")));
  const before = await hashes();
  expect(before).toHaveLength(8);
  const replay = page.getByRole("button", { name: "Replay vault close" });
  await replay.click();
  await expect(canvas).toHaveAttribute("data-motion", "seal");
  await expect(page.getByText("Motion replay")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(canvas).toHaveAttribute("data-motion", "idle");
  await replay.click();
  await expect(canvas).toHaveAttribute("data-motion", "seal");
  await expect(canvas).toHaveAttribute("data-motion", "idle", {
    timeout: 8500,
  });
  expect(await hashes()).toEqual(before);
});
