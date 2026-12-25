import { AGREEMENT_11_CHAIN_EVENTS } from "@/lib/demo/curated-agreements";
import {
  CURATED_CONTRACT_ID,
  CURATED_NETWORK,
  isCuratedAgreement11Scope,
  type CuratedChainScope,
} from "@/lib/demo/curated-chain-scope";

export type CuratedTxLookup = CuratedChainScope & {
  milestoneIndex?: number;
  action: string;
};

/** Verified Testnet tx hash for Agreement #11 only; undefined for any other scope. */
export function lookupCuratedTxHash(key: CuratedTxLookup): string | undefined {
  if (key.network !== CURATED_NETWORK || key.contractId !== CURATED_CONTRACT_ID) {
    return undefined;
  }
  if (!isCuratedAgreement11Scope(key)) return undefined;

  const row = AGREEMENT_11_CHAIN_EVENTS.find((e) => {
    if (e.action !== key.action) return false;
    const mi = "milestoneIndex" in e ? e.milestoneIndex : undefined;
    if (key.milestoneIndex !== undefined && mi !== key.milestoneIndex) return false;
    return true;
  });
  return row?.txHash;
}