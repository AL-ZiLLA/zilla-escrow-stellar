import { CONTRACT_ID } from "@/lib/design/tokens";

export const CURATED_NETWORK = "testnet" as const;
export const CURATED_AGREEMENT_ID = "11";
export const CURATED_CONTRACT_ID = CONTRACT_ID;

export type CuratedChainScope = {
  network: typeof CURATED_NETWORK;
  contractId: string;
  agreementId: string;
};

export function isCuratedAgreement11Scope(scope: {
  network?: string;
  contractId?: string;
  agreementId: string;
}): boolean {
  const network = scope.network ?? (process.env.NEXT_PUBLIC_STELLAR_NETWORK?.trim() || CURATED_NETWORK);
  const contract = scope.contractId ?? (process.env.NEXT_PUBLIC_CONTRACT_ID?.trim() || CURATED_CONTRACT_ID);
  return (
    network === CURATED_NETWORK &&
    contract === CURATED_CONTRACT_ID &&
    scope.agreementId === CURATED_AGREEMENT_ID
  );
}