export const TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";

export const NETWORK_CONFIG = {
  testnet: {
    networkPassphrase: TESTNET_PASSPHRASE,
    rpcUrl: process.env.NEXT_PUBLIC_RPC_URL ?? "https://soroban-testnet.stellar.org",
    horizonUrl: process.env.NEXT_PUBLIC_HORIZON_URL ?? "https://horizon-testnet.stellar.org",
    friendbotUrl: "https://friendbot.stellar.org",
  },
} as const;

export type StellarNetworkName = keyof typeof NETWORK_CONFIG;

export function assertTestnetOnly(): void {
  const net = process.env.NEXT_PUBLIC_STELLAR_NETWORK ?? "testnet";
  if (net === "public" || net === "mainnet" || net === "PUBLIC") {
    throw new Error("Refusing to start: PUBLIC/mainnet is not allowed for Zilla Escrow hackathon build.");
  }
  if (net !== "testnet") {
    throw new Error(`Unsupported network "${net}". Only testnet is enabled.`);
  }
}

export function getNetworkPassphrase(): string {
  assertTestnetOnly();
  return NETWORK_CONFIG.testnet.networkPassphrase;
}