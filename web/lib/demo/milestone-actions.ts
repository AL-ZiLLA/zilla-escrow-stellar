import type { AgreementView, EscrowRole, MilestoneStatus, PolicyCheck } from "@/lib/stellar/backend";

const TERMINAL: MilestoneStatus[] = ["released", "resolved", "refunded"];

export function isTerminal(status: MilestoneStatus): boolean {
  return TERMINAL.includes(status);
}

export function policyForMilestone(
  map: Record<number, PolicyCheck | null | undefined>,
  index: number,
): PolicyCheck | null {
  return map[index] ?? null;
}

export function canFund(role: EscrowRole, status: MilestoneStatus, busy: boolean): boolean {
  if (busy) return false;
  if (role !== "client") return false;
  if (isTerminal(status)) return false;
  return status === "created" || status === "accepted";
}

export function canSubmitProof(
  role: EscrowRole,
  status: MilestoneStatus,
  busy: boolean,
): boolean {
  if (busy) return false;
  if (role !== "agent" && role !== "provider") return false;
  if (isTerminal(status)) return false;
  return status === "funded";
}

export function canRelease(
  role: EscrowRole,
  status: MilestoneStatus,
  policy: PolicyCheck | null,
  busy: boolean,
  disputedBlocking: boolean,
): boolean {
  if (busy || disputedBlocking) return false;
  if (role !== "client") return false;
  if (isTerminal(status)) return false;
  if (status === "disputed") return false;
  return status === "proof_submitted" && !!policy?.passed;
}

export function canDispute(role: EscrowRole, status: MilestoneStatus, busy: boolean): boolean {
  if (busy) return false;
  if (role !== "client" && role !== "provider") return false;
  if (isTerminal(status)) return false;
  return status === "funded" || status === "proof_submitted";
}

export function canResolve(role: EscrowRole, status: MilestoneStatus, busy: boolean): boolean {
  if (busy) return false;
  if (role !== "arbiter") return false;
  if (isTerminal(status)) return false;
  return status === "disputed";
}

export function agreementHasOpenDispute(agreement: AgreementView): boolean {
  return agreement.milestones.some((m) => m.status === "disputed");
}