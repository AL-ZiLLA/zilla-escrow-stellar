import { NextResponse } from "next/server";
import { getBackendFromEnv } from "@/lib/stellar/backend";
import { assertTestnetOnly } from "@/lib/stellar/network";

export async function GET() {
  try {
    assertTestnetOnly();
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "network blocked" },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    network: "testnet",
    backend: getBackendFromEnv(),
    contractId: process.env.NEXT_PUBLIC_CONTRACT_ID ?? null,
  });
}