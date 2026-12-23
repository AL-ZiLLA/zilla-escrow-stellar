#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
JSON="$ROOT/deployments/testnet.json"
CID=$(jq -r '.contractId' "$JSON")
SAC=$(jq -r '.nativeXlmSac // empty' "$JSON")
[[ -n "$CID" && "$CID" != "null" ]] || { echo "Deploy contract first"; exit 1; }

export STELLAR_NETWORK=testnet
stellar keys generate demo-client --network testnet --overwrite
stellar keys generate demo-provider --network testnet --overwrite
for k in demo-client demo-provider; do
  curl -sSf "https://friendbot.stellar.org?addr=$(stellar keys address "$k")" >/dev/null
done

# Smoke invoke: read agreement 1 if exists
stellar contract invoke --id "$CID" --network testnet --source demo-client -- get_agreement --id 1 \
  && echo "get_agreement ok" || echo "get_agreement skipped (no agreement yet)"

echo "Wire full CLI flow after first browser demo records agreement id."
exit 0