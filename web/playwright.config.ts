import { defineConfig, devices } from "@playwright/test";
import testnet from "./lib/deployments/testnet.json" assert { type: "json" };

const contractId = process.env.NEXT_PUBLIC_CONTRACT_ID || testnet.contractId || "";
const xlmSac = process.env.NEXT_PUBLIC_XLM_SAC_ADDRESS || testnet.nativeXlmSac || "";

export default defineConfig({
  testDir: "./e2e",
  testIgnore: process.env.CI ? ["**/report-live-ids.spec.ts", "**/screenshots.spec.ts"] : [],
  fullyParallel: true,
  workers: process.env.CI ? 4 : undefined,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
  },
  webServer: {
    command: process.env.CI
      ? "npm run start -- --port 3000"
      : "npm run dev -- --port 3000",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: process.env.CI ? 60_000 : 120_000,
    env: {
      ...process.env,
      NEXT_PUBLIC_CONTRACT_ID: contractId,
      NEXT_PUBLIC_XLM_SAC_ADDRESS: xlmSac,
    },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});