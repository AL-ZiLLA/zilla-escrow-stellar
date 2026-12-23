import { Keypair } from "@stellar/stellar-sdk";
import { NETWORK_CONFIG } from "./network";

export const DEMO_KEYS_STORAGE = "zilla-escrow-demo-keys";

export interface DemoKeyBundle {
  provider: string;
  client: string;
  agent: string;
  arbiter: string;
  /** Secret keys — testnet demo only, never commit */
  secrets: Record<string, string>;
  createdAt: string;
}

export function generateDemoKeypair(): { publicKey: string; secret: string } {
  const kp = Keypair.random();
  return { publicKey: kp.publicKey(), secret: kp.secret() };
}

export function createDemoBundle(): DemoKeyBundle {
  const roles = ["provider", "client", "agent", "arbiter"] as const;
  const secrets: Record<string, string> = {};
  const bundle: Partial<DemoKeyBundle> = { secrets, createdAt: new Date().toISOString() };
  for (const role of roles) {
    const { publicKey, secret } = generateDemoKeypair();
    bundle[role] = publicKey;
    secrets[role] = secret;
  }
  return bundle as DemoKeyBundle;
}

export async function fundViaFriendbot(publicKey: string): Promise<string> {
  const url = `${NETWORK_CONFIG.testnet.friendbotUrl}?addr=${encodeURIComponent(publicKey)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Friendbot funding failed (${res.status})`);
  }
  const body = (await res.json()) as { hash?: string };
  return body.hash ?? "friendbot-funded";
}

export async function fundDemoAccounts(bundle: DemoKeyBundle): Promise<string[]> {
  const keys = [bundle.client, bundle.provider, bundle.agent, bundle.arbiter];
  const hashes: string[] = [];
  for (const key of keys) {
    hashes.push(await fundViaFriendbot(key));
  }
  return hashes;
}