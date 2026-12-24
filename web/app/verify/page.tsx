import { contractUrl, txUrl } from "@/lib/stellar/explorer";
import testnet from "@/lib/deployments/testnet.json";

type DeploymentRecord = {
  contractId?: string | null;
  wasmHash?: string | null;
  deployTxHash?: string | null;
  initTxHash?: string | null;
  demoTxHashes?: string[];
};

function resolveContractId(deployment: DeploymentRecord): string | null {
  if (deployment.contractId) return deployment.contractId;
  const fromEnv = process.env.NEXT_PUBLIC_CONTRACT_ID?.trim();
  return fromEnv || null;
}

export default function VerifyPage() {
  const deployment = testnet as DeploymentRecord;
  const contractId = resolveContractId(deployment);
  const wasmHash = deployment.wasmHash;
  const deployTxHash = deployment.deployTxHash;
  const initTxHash = deployment.initTxHash;

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-[32px] font-semibold">Verify deployment</h1>
      <p className="text-[13px] text-secondary">
        Soroban escrow on Stellar testnet — WASM and deploy transaction hashes are public on Stellar
        Expert.
      </p>
      <dl className="space-y-4 font-mono text-[13px]">
        <div>
          <dt className="text-muted">Contract ID</dt>
          <dd data-testid="verify-contract-id">
            {contractId ? (
              <a href={contractUrl(contractId)} className="text-funded underline">
                {contractId}
              </a>
            ) : (
              "Pending — run ./scripts/deploy-testnet.sh and set NEXT_PUBLIC_CONTRACT_ID"
            )}
          </dd>
        </div>
        <div>
          <dt className="text-muted">WASM hash</dt>
          <dd className="text-secondary" data-testid="verify-wasm-hash">
            {wasmHash ?? "—"}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Deploy tx</dt>
          <dd data-testid="verify-deploy-tx">
            {deployTxHash ? (
              <a href={txUrl(deployTxHash)} className="text-funded underline">
                {deployTxHash}
              </a>
            ) : (
              "—"
            )}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Init tx</dt>
          <dd data-testid="verify-init-tx">
            {initTxHash ? (
              <a href={txUrl(initTxHash)} className="text-funded underline">
                {initTxHash}
              </a>
            ) : (
              "—"
            )}
          </dd>
        </div>
      </dl>
      <section>
        <h2 className="text-[18px] font-semibold">Demo transactions</h2>
        <ul className="mt-2 list-disc pl-5 text-[13px] text-secondary">
          {(deployment.demoTxHashes ?? []).length === 0 ? (
            <li>Recorded after CLI demo-flow on testnet</li>
          ) : (
            deployment.demoTxHashes!.map((h) => (
              <li key={h}>
                <a href={txUrl(h)} className="text-funded underline">
                  {h}
                </a>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}