import {
  Account,
  Address,
  Contract,
  Keypair,
  nativeToScVal,
  rpc,
  scValToNative,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import { getNetworkPassphrase, NETWORK_CONFIG } from "./network";

export async function fetchCurrentLedger(): Promise<number> {
  const server = new rpc.Server(NETWORK_CONFIG.testnet.rpcUrl);
  const latest = await server.getLatestLedger();
  return latest.sequence;
}

export async function waitForLedgerPastDue(
  dueLedger: number,
  maxWaitMs = 120_000,
  onLedger?: (sequence: number) => boolean,
  readLedger = fetchCurrentLedger,
): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    const seq = await readLedger();
    if (onLedger && !onLedger(seq)) throw new Error("Demo run retired");
    if (seq > dueLedger) return;
    await new Promise((r) => setTimeout(r, 5_000));
  }
  throw new Error(`Testnet ledger did not pass due ${dueLedger} within ${maxWaitMs}ms`);
}

export async function rpcAvailable(): Promise<boolean> {
  try {
    const server = new rpc.Server(NETWORK_CONFIG.testnet.rpcUrl);
    await server.getLatestLedger();
    return true;
  } catch {
    return false;
  }
}

export async function invokeContract<T = unknown>(params: {
  contractId: string;
  method: string;
  args: xdr.ScVal[];
  signerSecret: string;
}): Promise<{ txHash: string; result?: T }> {
  const server = new rpc.Server(NETWORK_CONFIG.testnet.rpcUrl);
  const signer = Keypair.fromSecret(params.signerSecret);
  const account = await server.getAccount(signer.publicKey());
  const contract = new Contract(params.contractId);
  const tx = new TransactionBuilder(account, {
    fee: "200000",
    networkPassphrase: getNetworkPassphrase(),
  })
    .addOperation(contract.call(params.method, ...params.args))
    .setTimeout(180)
    .build();

  const prepared = await server.prepareTransaction(tx);
  prepared.sign(signer);
  const send = await server.sendTransaction(prepared);
  if (send.status === "ERROR") {
    throw new Error(`Transaction failed: ${send.errorResult?.toString() ?? "unknown"}`);
  }
  let hash = send.hash;
  if (send.status === "PENDING" || send.status === "DUPLICATE" || send.status === "TRY_AGAIN_LATER") {
    const polled = await server.pollTransaction(hash);
    if (!polled || polled.status !== "SUCCESS") {
      throw new Error(`Transaction did not succeed: ${polled?.status ?? "timeout"}`);
    }
    hash = polled.txHash ?? hash;
    const retval = polled.returnValue;
    return { txHash: hash, result: retval ? (scValToNative(retval) as T) : undefined };
  }
  return { txHash: hash };
}

export async function simulateContract<T = unknown>(params: {
  contractId: string;
  method: string;
  args: xdr.ScVal[];
  sourcePublicKey?: string;
}): Promise<T> {
  const server = new rpc.Server(NETWORK_CONFIG.testnet.rpcUrl);
  const pk = params.sourcePublicKey ?? Keypair.random().publicKey();
  let account: Account;
  try {
    const a = await server.getAccount(pk);
    account = new Account(a.accountId(), a.sequenceNumber());
  } catch {
    account = new Account(pk, "0");
  }
  const tx = new TransactionBuilder(account, {
    fee: "100",
    networkPassphrase: getNetworkPassphrase(),
  })
    .addOperation(new Contract(params.contractId).call(params.method, ...params.args))
    .setTimeout(30)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error(sim.error);
  }
  return scValToNative(sim.result!.retval) as T;
}

export function addressVal(pk: string): xdr.ScVal {
  return Address.fromString(pk).toScVal();
}

export function bytes32Val(hexOrBytes: Uint8Array | string): xdr.ScVal {
  const buf =
    typeof hexOrBytes === "string"
      ? Uint8Array.from(hexOrBytes.padStart(64, "0").match(/.{2}/g)!.slice(0, 32).map((h) => parseInt(h, 16)))
      : hexOrBytes;
  return xdr.ScVal.scvBytes(buf);
}

export function u64Val(n: bigint | number): xdr.ScVal {
  return nativeToScVal(n, { type: "u64" });
}

export function u32Val(n: number): xdr.ScVal {
  return nativeToScVal(n, { type: "u32" });
}

export function i128VecVal(amounts: bigint[]): xdr.ScVal {
  return nativeToScVal(amounts.map((a) => a), { type: "i128" });
}

export function u32VecVal(vals: number[]): xdr.ScVal {
  return nativeToScVal(vals, { type: "u32" });
}