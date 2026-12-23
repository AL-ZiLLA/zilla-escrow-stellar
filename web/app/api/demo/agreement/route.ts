import { NextResponse } from "next/server";
import type { AgreementView } from "@/lib/stellar/backend";
import { putDemoAgreement, resolveDemoAgreement } from "@/lib/demo/agreement-store";

export async function POST(request: Request) {
  let view: AgreementView;
  try {
    const text = await request.text();
    if (!text.trim()) {
      return NextResponse.json({ error: "empty body" }, { status: 400 });
    }
    view = JSON.parse(text) as AgreementView;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  if (!view?.id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }
  putDemoAgreement(view);
  return NextResponse.json({ ok: true });
}

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }
  const agreement = resolveDemoAgreement(id);
  if (!agreement) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(agreement);
}