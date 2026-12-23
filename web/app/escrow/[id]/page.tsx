import Link from "next/link";
import { notFound } from "next/navigation";
import { AuditTrail } from "@/components/AuditTrail";
import { MilestoneStepper } from "@/components/MilestoneStepper";
import type { AgreementView } from "@/lib/stellar/backend";
import { fetchAgreementFromChain } from "@/lib/stellar/contract-read";

async function loadAgreement(id: string): Promise<AgreementView | null> {
  const contractId = process.env.NEXT_PUBLIC_CONTRACT_ID;
  if (contractId) {
    const onChain = await fetchAgreementFromChain(contractId, id);
    if (onChain) return onChain;
  }
  const base = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : process.env.NEXT_PUBLIC_APP_URL ?? "http://127.0.0.1:3000";
  try {
    const res = await fetch(`${base}/api/agreement/${id}`, { cache: "no-store" });
    if (res.ok) return (await res.json()) as AgreementView;
  } catch {
    /* fall through */
  }
  return null;
}

export default async function EscrowReadOnlyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const agreement = await loadAgreement(id);
  if (!agreement) notFound();

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div>
        <h1 className="text-[24px] font-semibold">Agreement #{id}</h1>
        <p className="mt-1 text-[13px] text-muted">
          Shareable judge view ·{" "}
          <Link href="/demo" className="text-funded underline">
            Open demo workspace
          </Link>
        </p>
        <dl className="mt-4 grid gap-2 font-mono text-[12px] text-secondary md:grid-cols-2">
          <div>
            <dt className="text-muted">Provider</dt>
            <dd>{agreement.provider}</dd>
          </div>
          <div>
            <dt className="text-muted">Client</dt>
            <dd>{agreement.client}</dd>
          </div>
        </dl>
        <div className="mt-6">
          <MilestoneStepper agreement={agreement} activeIndex={0} />
        </div>
      </div>
      <AuditTrail events={[]} verified={false} />
    </div>
  );
}