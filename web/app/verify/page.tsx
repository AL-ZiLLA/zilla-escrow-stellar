import { contractUrl, txUrl } from "@/lib/stellar/explorer";
import testnet from "@/lib/deployments/testnet.json";
import { AGREEMENT_11_CHAIN_EVENTS } from "@/lib/demo/curated-agreements";
import { CONTRACT_ID } from "@/lib/design/tokens";

type DeploymentRecord = {
  contractId?: string | null;
  wasmHash?: string | null;
  deployTxHash?: string | null;
  initTxHash?: string | null;
  demoTxHashes?: string[];
};

function resolveContractId(deployment: DeploymentRecord): string {
  if (deployment.contractId) return deployment.contractId;
  return process.env.NEXT_PUBLIC_CONTRACT_ID?.trim() || CONTRACT_ID;
}

export default function VerifyPage() {
  const deployment = testnet as DeploymentRecord;
  const contractId = resolveContractId(deployment);
  const curated = AGREEMENT_11_CHAIN_EVENTS.map((e) => e.txHash);
  const demoHashes = (deployment.demoTxHashes ?? []).length > 0 ? deployment.demoTxHashes! : curated;

  return (
    <div className="min-w-0 max-w-2xl space-y-6 overflow-x-hidden">
      <h1 className="font-display text-[32px] font-extrabold text-white">Verify deployment</h1>
      <p className="text-[15px] text-secondary">
        Soroban escrow on Stellar testnet — contract, WASM, and curated Agreement #11 receipts.
      </p>
      <dl className="min-w-0 space-y-4 font-mono text-[13px]">
        <div className="min-w-0">
          <dt className="text-secondary">Contract ID</dt>
          <dd data-testid="verify-contract-id" className="break-all">
            <a href={contractUrl(contractId)} className="text-mint underline">
              {contractId}
            </a>
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-secondary">WASM hash</dt>
          <dd className="break-all text-secondary" data-testid="verify-wasm-hash">
            {deployment.wasmHash ?? "—"}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-secondary">Deploy tx</dt>
          <dd data-testid="verify-deploy-tx" className="break-all">
            {deployment.deployTxHash ? (
              <a href={txUrl(deployment.deployTxHash)} className="text-mint underline">
                {deployment.deployTxHash}
              </a>
            ) : (
              "—"
            )}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-secondary">Init tx</dt>
          <dd data-testid="verify-init-tx" className="break-all">
            {deployment.initTxHash ? (
              <a href={txUrl(deployment.initTxHash)} className="text-mint underline">
                {deployment.initTxHash}
              </a>
            ) : (
              "—"
            )}
          </dd>
        </div>
      </dl>
      <section className="min-w-0">
        <h2 className="text-[18px] font-semibold text-white">Curated Agreement #11 receipts</h2>
        <p className="mt-1 text-[13px] text-secondary">
          Traceable public Testnet hashes for the stored homepage example. Partial history is never padded.
        </p>
        <ul className="mt-3 list-disc space-y-2 break-all pl-5 text-[13px] text-secondary">
          {demoHashes.map((h) => (
            <li key={h}>
              <a href={txUrl(h)} className="text-mint underline">
                {h}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}