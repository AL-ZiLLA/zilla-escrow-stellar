import { NextResponse } from "next/server";
import type { AgreementView, AuditEvent } from "@/lib/stellar/backend";
import { putDemoSession, resolveDemoAgreement, resolveDemoAuditEvents } from "@/lib/demo/agreement-store";

export async function POST(request: Request) {
  let agreement: AgreementView;
  let events: AuditEvent[];
  try {
    const text = await request.text();
    if (!text.trim()) {
      return NextResponse.json({ error: "empty body" }, { status: 400 });
    }
    const parsed = JSON.parse(text) as { agreement?: AgreementView; events?: AuditEvent[] } & AgreementView;
    if (parsed.agreement?.id) {
      agreement = parsed.agreement;
      events = parsed.events ?? [];
    } else if (parsed.id && parsed.milestones) {
      agreement = parsed;
      events = [];
    } else {
      return NextResponse.json({ error: "agreement required" }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  if (!agreement.id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }
  putDemoSession(agreement, events);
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
  return NextResponse.json({
    agreement,
    events: resolveDemoAuditEvents(id),
  });
}