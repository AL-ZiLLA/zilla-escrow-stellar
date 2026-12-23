import type { AgreementView, AuditEvent } from "@/lib/stellar/backend";
import { defaultSimulatedAgreement } from "@/lib/stellar/simulated-backend";

export type DemoSession = {
  agreement: AgreementView;
  events: AuditEvent[];
};

const STORE_KEY = "__zilla_escrow_demo_sessions__";

function demoStore(): Map<string, DemoSession> {
  const g = globalThis as typeof globalThis & {
    [STORE_KEY]?: Map<string, DemoSession>;
  };
  if (!g[STORE_KEY]) {
    g[STORE_KEY] = new Map();
  }
  return g[STORE_KEY];
}

export function putDemoSession(agreement: AgreementView, events: AuditEvent[]): void {
  demoStore().set(agreement.id, { agreement, events });
}

/** @deprecated use putDemoSession */
export function putDemoAgreement(view: AgreementView): void {
  const existing = demoStore().get(view.id);
  putDemoSession(view, existing?.events ?? []);
}

export function getDemoSession(id: string): DemoSession | null {
  return demoStore().get(id) ?? null;
}

export function resolveDemoAgreement(id: string): AgreementView | null {
  const session = getDemoSession(id);
  if (session) return session.agreement;
  return id === "1" ? defaultSimulatedAgreement("1") : null;
}

export function resolveDemoAuditEvents(id: string): AuditEvent[] {
  return getDemoSession(id)?.events ?? [];
}