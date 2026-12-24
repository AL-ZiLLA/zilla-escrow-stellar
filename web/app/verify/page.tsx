import { contractUrl, txUrl } from "@/lib/stellar/explorer";
import testnet from "@/lib/deployments/testnet.json";

export default function VerifyPage() {
  const deployment = testnet as {
    contractId?: string | null;
    wasmHash?: string | null;
    deployTxHash?: string | null;
    demoTxHashes?: string[];
  };

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-[32px] font-semibold">Verify deployment</h1>
      <dl className="space-y-4 font-mono text-[13px]">
        <div>
          <dt className="text-muted">Contract ID</dt>
          <dd>
            {deployment.contractId ? (
              <a href={contractUrl(deployment.contractId)} className="text-funded underline">
                {deployment.contractId}
              </a>
            ) : (
              "Pending — run ./scripts/deploy-testnet.sh and set NEXT_PUBLIC_CONTRACT_ID"
            )}
          </dd>
        </div>
        <div>
          <dt className="text-muted">WASM hash</dt>
          <dd className="text-secondary">{deployment.wasmHash ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-muted">Deploy tx</dt>
          <dd>
            {deployment.deployTxHash ? (
              <a href={txUrl(deployment.deployTxHash)} className="text-funded underline">
                {deployment.deployTxHash}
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