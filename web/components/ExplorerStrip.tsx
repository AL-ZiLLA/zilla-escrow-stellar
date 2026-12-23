import { accountUrl, contractUrl, truncateHash } from "@/lib/stellar/explorer";

export function ExplorerStrip({
  contractId,
  accounts,
}: {
  contractId?: string;
  accounts?: Record<string, string>;
}) {
  const cid = contractId ?? process.env.NEXT_PUBLIC_CONTRACT_ID ?? "— deploy pending —";
  return (
    <section className="mt-6 rounded-lg border border-border bg-surface p-4">
      <h2 className="text-[13px] font-semibold uppercase tracking-wide text-muted">Verification</h2>
      <dl className="mt-2 grid gap-2 font-mono text-[13px] md:grid-cols-2">
        <div>
          <dt className="text-muted">Contract</dt>
          <dd>
            {cid.startsWith("C") ? (
              <a href={contractUrl(cid)} className="text-funded hover:underline" target="_blank" rel="noreferrer">
                {truncateHash(cid, 8, 8)} ↗
              </a>
            ) : (
              <span className="text-secondary">{cid}</span>
            )}
          </dd>
        </div>
        {accounts &&
          Object.entries(accounts).map(([role, pk]) => (
            <div key={role}>
              <dt className="text-muted capitalize">{role}</dt>
              <dd>
                <a href={accountUrl(pk)} className="text-funded hover:underline" target="_blank" rel="noreferrer">
                  {truncateHash(pk, 6, 6)} ↗
                </a>
              </dd>
            </div>
          ))}
      </dl>
    </section>
  );
}