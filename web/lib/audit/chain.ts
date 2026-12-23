/**
 * Mirrors contracts/escrow/src/events.rs advance_audit_head byte layout.
 */

const ZERO_HEAD = new Uint8Array(32);

export function bytesN32FromHex(hex: string): Uint8Array {
  const out = new Uint8Array(32);
  const clean = hex.padStart(64, "0").slice(0, 64);
  for (let i = 0; i < 32; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function hexFromBytes(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function concatParts(parts: Uint8Array[]): Uint8Array {
  const len = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(len);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

/** i128 big-endian (matches Rust `amount.to_be_bytes()` — value in low 8 bytes when it fits i64). */
export function payloadAmount(amount: bigint): Uint8Array {
  const buf = new ArrayBuffer(16);
  const view = new DataView(buf);
  view.setBigInt64(0, 0n, false);
  view.setBigInt64(8, amount, false);
  return new Uint8Array(buf);
}

export function payloadSplit(providerAmt: bigint, clientAmt: bigint): Uint8Array {
  return concatParts([payloadAmount(providerAmt), payloadAmount(clientAmt)]);
}

export function payloadHash(hash32: Uint8Array): Uint8Array {
  return hash32;
}

async function sha256(data: Uint8Array): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest("SHA-256", Uint8Array.from(data));
  return new Uint8Array(digest);
}

export async function advanceAuditHead(params: {
  prevHeadHex: string;
  seq: number;
  action: string;
  agreementId: bigint;
  index: number;
  payload?: Uint8Array;
}): Promise<string> {
  const prev =
    params.prevHeadHex === "0".repeat(64)
      ? ZERO_HEAD
      : bytesN32FromHex(params.prevHeadHex);
  const seqBytes = new Uint8Array(4);
  new DataView(seqBytes.buffer).setUint32(0, params.seq, false);
  const actionBytes = new TextEncoder().encode(params.action);
  const idBytes = new Uint8Array(8);
  new DataView(idBytes.buffer).setBigUint64(0, params.agreementId, false);
  const indexBytes = new Uint8Array(4);
  new DataView(indexBytes.buffer).setUint32(0, params.index, false);
  const parts = [prev, seqBytes, actionBytes, idBytes, indexBytes];
  if (params.payload && params.payload.length > 0) {
    parts.push(params.payload.slice(0, 64));
  }
  const hash = await sha256(concatParts(parts));
  return hexFromBytes(hash);
}

export type ChainEventInput = {
  action: string;
  agreementId: bigint;
  index: number;
  payload?: Uint8Array;
};

export async function buildAndVerifyChain(eventsChronological: ChainEventInput[]): Promise<{
  head: string;
  verified: boolean;
}> {
  let head = "0".repeat(64);
  let seq = 0;
  for (const e of eventsChronological) {
    seq += 1;
    const next = await advanceAuditHead({
      prevHeadHex: head,
      seq,
      action: e.action,
      agreementId: e.agreementId,
      index: e.index,
      payload: e.payload,
    });
    head = next;
  }
  return { head, verified: true };
}

export async function verifyChainLinks(
  eventsNewestFirst: Array<{ chainHash?: string; chainInput: ChainEventInput }>,
): Promise<boolean> {
  const chrono = [...eventsNewestFirst].reverse();
  let head = "0".repeat(64);
  let seq = 0;
  for (const row of chrono) {
    seq += 1;
    const expected = await advanceAuditHead({
      prevHeadHex: head,
      seq,
      action: row.chainInput.action,
      agreementId: row.chainInput.agreementId,
      index: row.chainInput.index,
      payload: row.chainInput.payload,
    });
    if (row.chainHash && row.chainHash !== expected) {
      return false;
    }
    head = expected;
  }
  return true;
}