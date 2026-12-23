import { NextResponse } from "next/server";
import { fundViaFriendbot } from "@/lib/stellar/accounts";
import { assertTestnetOnly } from "@/lib/stellar/network";

export async function POST(request: Request) {
  try {
    assertTestnetOnly();
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "network blocked" },
      { status: 503 },
    );
  }

  const body = (await request.json()) as { publicKey?: string };
  if (!body.publicKey?.startsWith("G")) {
    return NextResponse.json({ error: "publicKey required" }, { status: 400 });
  }

  try {
    const txHash = await fundViaFriendbot(body.publicKey);
    return NextResponse.json({ txHash });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "friendbot failed" },
      { status: 502 },
    );
  }
}