import { NETWORK_CONFIG } from "./network";

/** Best-effort ledger sequence for a confirmed testnet transaction. */
export async function fetchTxLedger(txHash: string): Promise<number | undefined> {
  const base = NETWORK_CONFIG.testnet.horizonUrl.replace(/\/$/, "");
  try {
    const res = await fetch(`${base}/transactions/${txHash}`);
    if (!res.ok) return undefined;
    const body = (await res.json()) as { ledger?: number };
    return typeof body.ledger === "number" ? body.ledger : undefined;
  } catch {
    return undefined;
  }
}