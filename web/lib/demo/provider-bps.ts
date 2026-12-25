import type { AgreementView, AuditEvent } from "@/lib/stellar/backend";
import { isCuratedAgreement11Scope } from "@/lib/demo/curated-chain-scope";

const STROOPS = 10_000_000n;

function parseXlmStroops(amount: string): bigint {
  const [whole, frac = ""] = amount.split(".");
  const fracPadded = (frac + "0000000").slice(0, 7);
  return BigInt(whole) * STROOPS + BigInt(fracPadded);
}

/** Derive provider share (bps) from resolved audit payload split (two i128 amounts). */
export function providerBpsFromSplitPayloadHex(
  payloadHex: string | undefined,
  milestoneAmount: string,
): number | undefined {
  if (!payloadHex || payloadHex.length < 64) return undefined;
  const total = parseXlmStroops(milestoneAmount);
  if (total <= 0n) return undefined;
  const providerHex = payloadHex.slice(0, 32);
  const provider = stroopsFromI128BeHex(providerHex);
  if (provider < 0n || provider > total) return undefined;
  return Number((provider * 10_000n) / total);
}

function stroopsFromI128BeHex(hex32: string): bigint {
  const clean = hex32.padStart(32, "0").slice(0, 32);
  const bytes = new Uint8Array(16);
  for (let i = 0; i < 16; i++) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  const view = new DataView(bytes.buffer);
  return view.getBigInt64(8, false);
}

export function providerBpsForMilestone(
  agreement: AgreementView,
  events: AuditEvent[],
  index: number,
  agreementId: string,
): number | undefined {
  const m = agreement.milestones[index];
  if (!m || m.status !== "resolved") return undefined;
  if (m.providerBps !== undefined) return m.providerBps;

  const resolved = events.find((e) => e.action === "resolved" && e.milestoneIndex === index);
  const fromPayload = providerBpsFromSplitPayloadHex(
    resolved?.chainInput?.payloadHex,
    m.amount,
  );
  if (fromPayload !== undefined) return fromPayload;

  if (isCuratedAgreement11Scope({ agreementId }) && index === 1) {
    return 6000;
  }
  return undefined;
}

export function attachProviderBpsToAgreement(
  agreement: AgreementView,
  events: AuditEvent[],
): AgreementView {
  const milestones = agreement.milestones.map((m) => {
    if (m.status !== "resolved") return m;
    const bps = providerBpsForMilestone(agreement, events, m.index, agreement.id);
    return bps === undefined ? m : { ...m, providerBps: bps };
  });
  return { ...agreement, milestones };
}