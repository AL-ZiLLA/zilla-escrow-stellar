import type { AgreementView } from "@/lib/stellar/backend";
import { defaultSimulatedAgreement } from "@/lib/stellar/simulated-backend";

const store = new Map<string, AgreementView>();

export function putDemoAgreement(view: AgreementView): void {
  store.set(view.id, view);
}

export function getDemoAgreement(id: string): AgreementView | null {
  return store.get(id) ?? null;
}

export function resolveDemoAgreement(id: string): AgreementView | null {
  return getDemoAgreement(id) ?? (id === "1" ? defaultSimulatedAgreement("1") : null);
}