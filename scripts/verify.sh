#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
JSON="$ROOT/deployments/testnet.json"
CID=$(jq -r '.contractId // empty' "$JSON")
if [[ -z "$CID" ]]; then
  echo "No contractId in deployments/testnet.json yet."
  exit 0
fi
echo "Contract: https://stellar.expert/explorer/testnet/contract/$CID"