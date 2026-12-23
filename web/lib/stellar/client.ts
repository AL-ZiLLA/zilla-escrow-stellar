import { assertTestnetOnly, NETWORK_CONFIG } from "./network";
import * as StellarSdk from "@stellar/stellar-sdk";

let rpc: StellarSdk.rpc.Server | null = null;
let horizon: StellarSdk.Horizon.Server | null = null;

export function getRpcServer(): StellarSdk.rpc.Server {
  assertTestnetOnly();
  if (!rpc) {
    rpc = new StellarSdk.rpc.Server(NETWORK_CONFIG.testnet.rpcUrl);
  }
  return rpc;
}

export function getHorizonServer(): StellarSdk.Horizon.Server {
  assertTestnetOnly();
  if (!horizon) {
    horizon = new StellarSdk.Horizon.Server(NETWORK_CONFIG.testnet.horizonUrl);
  }
  return horizon;
}

export { StellarSdk };