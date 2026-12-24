const BASE = "https://stellar.expert/explorer/testnet";

export function txUrl(hash: string) {
  return `${BASE}/tx/${hash}`;
}

export function contractUrl(id: string) {
  return `${BASE}/contract/${id}`;
}

export function accountUrl(publicKey: string) {
  return `${BASE}/account/${publicKey}`;
}

export function truncateHash(value: string, lead = 6, tail = 6) {
  if (value.length <= lead + tail + 1) return value;
  return `${value.slice(0, lead)}…${value.slice(-tail)}`;
}