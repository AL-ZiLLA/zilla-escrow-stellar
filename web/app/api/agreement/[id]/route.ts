import { NextResponse } from "next/server";
import { getDemoSession, resolveDemoAgreement } from "@/lib/demo/agreement-store";
import { fetchAgreementFromChain } from "@/lib/stellar/contract-read";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const contractId = process.env.NEXT_PUBLIC_CONTRACT_ID;
  if (contractId) {
    const agreement = await fetchAgreementFromChain(contractId, id);
    if (agreement) {
      return NextResponse.json(agreement);
    }
  }
  const session = getDemoSession(id);
  if (session) {
    return NextResponse.json(session.agreement);
  }
  const demo = resolveDemoAgreement(id);
  if (demo) {
    return NextResponse.json(demo);
  }
  return NextResponse.json({ error: "Agreement not found" }, { status: 404 });
}