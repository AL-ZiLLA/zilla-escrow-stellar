import { NextResponse } from "next/server";
import { fetchAgreementFromChain } from "@/lib/stellar/contract-read";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const contractId = process.env.NEXT_PUBLIC_CONTRACT_ID;
  if (!contractId) {
    return NextResponse.json({ error: "Contract not deployed" }, { status: 503 });
  }
  const agreement = await fetchAgreementFromChain(contractId, id);
  if (!agreement) {
    return NextResponse.json({ error: "Agreement not found" }, { status: 404 });
  }
  return NextResponse.json(agreement);
}