import type { AgreementView, MilestoneStatus } from "@/lib/stellar/backend";

const STROOPS = 10_000_000n;

function parseXlm(amount: string): bigint {
  const [whole, frac = ""] = amount.split(".");
  const fracPadded = (frac + "0000000").slice(0, 7);
  return BigInt(whole) * STROOPS + BigInt(fracPadded);
}

function formatXlm(stroops: bigint): string {
  const neg = stroops < 0n;
  const v = neg ? -stroops : stroops;
  const whole = v / STROOPS;
  const frac = v % STROOPS;
  const fracStr = frac.toString().padStart(7, "0").replace(/0+$/, "") || "0";
  return `${neg ? "-" : ""}${whole}.${fracStr.padEnd(1, "0")}`;
}

const TERMINAL: MilestoneStatus[] = ["released", "resolved", "refunded"];

export function agreementFinancials(agreement: AgreementView): {
  funded: string;
  paidProvider: string;
  returnedClient: string;
  held: string;
  fundedNum: number;
  providerNum: number;
  clientNum: number;
  heldNum: number;
  splitVerified: boolean;
} {
  let funded = 0n;
  let provider = 0n;
  let client = 0n;
  let held = 0n;
  let splitVerified = true;

  for (const m of agreement.milestones) {
    const amt = parseXlm(m.amount);
    const progressed =
      m.status !== "created" && m.status !== "accepted";
    if (progressed) funded += amt;

    if (m.status === "released") {
      provider += amt;
    } else if (m.status === "refunded") {
      client += amt;
    } else if (m.status === "resolved") {
      if (m.providerBps === undefined) {
        splitVerified = false;
      } else {
        const toProvider = (amt * BigInt(m.providerBps)) / 10_000n;
        provider += toProvider;
        client += amt - toProvider;
      }
    } else if (m.status === "funded" || m.status === "proof_submitted" || m.status === "disputed") {
      held += amt;
    }
  }

  const fundedNum = Number(funded) / Number(STROOPS);
  const providerNum = Number(provider) / Number(STROOPS);
  const clientNum = Number(client) / Number(STROOPS);
  const heldNum = Number(held) / Number(STROOPS);

  return {
    funded: formatXlm(funded),
    paidProvider: formatXlm(provider),
    returnedClient: formatXlm(client),
    held: formatXlm(held),
    fundedNum,
    providerNum,
    clientNum,
    heldNum,
    splitVerified,
  };
}

export function allMilestonesTerminal(agreement: AgreementView): boolean {
  return agreement.milestones.every((m) => TERMINAL.includes(m.status));
}

export function agreementSettledLabel(agreement: AgreementView): "Settled" | "Refunded" | "In progress" {
  if (agreement.milestones.some((m) => m.status === "refunded") && allMilestonesTerminal(agreement)) {
    return "Refunded";
  }
  if (allMilestonesTerminal(agreement)) return "Settled";
  return "In progress";
}