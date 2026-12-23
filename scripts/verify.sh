#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
JSON="$ROOT/deployments/testnet.json"
CID=$(jq -r '.contractId // empty' "$JSON")
RPC=$(jq -r '.rpcUrl // "https://soroban-testnet.stellar.org"' "$JSON")
if [[ -z "$CID" || "$CID" == "null" ]]; then
  echo "No contractId in deployments/testnet.json"
  exit 1
fi
curl -sSf -X POST "$RPC" -H 'Content-Type: application/json' \
  -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"getLedgerEntries\",\"params\":{\"keys\":[\"$(stellar contract id --contract-id "$CID" 2>/dev/null || echo "$CID")\"]}}" \
  >/dev/null && echo "RPC reachable"
echo "Contract: https://stellar.expert/explorer/testnet/contract/$CID"
echo "WASM hash: $(jq -r '.wasmHash' "$JSON")"