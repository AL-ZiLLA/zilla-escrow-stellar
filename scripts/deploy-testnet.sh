#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/contracts/escrow"

export STELLAR_NETWORK=testnet
export STELLAR_SOROBAN_RPC_URL="${STELLAR_SOROBAN_RPC_URL:-https://soroban-testnet.stellar.org}"

if ! stellar keys address deployer >/dev/null 2>&1; then
  stellar keys generate --global deployer --network testnet --fund
else
  DEPLOYER_ADDR="$(stellar keys address deployer)"
  curl -sSf "https://friendbot.stellar.org?addr=${DEPLOYER_ADDR}" >/dev/null || true
fi
DEPLOYER_ADDR="$(stellar keys address deployer)"

stellar contract build
WASM="$ROOT/contracts/target/wasm32v1-none/release/zilla_escrow.wasm"
if [[ ! -f "$WASM" ]]; then
  echo "WASM not found at $WASM" >&2
  exit 1
fi
WASM_HASH="$(sha256sum "$WASM" | awk '{print $1}')"

UPLOAD_HASH="$(stellar contract upload --wasm "$WASM" --source deployer --network testnet)"
DEPLOY_OUT="$(stellar contract deploy --wasm-hash "$UPLOAD_HASH" --source deployer --network testnet 2>&1 | tee /dev/stderr)"
CID="$(echo "$DEPLOY_OUT" | tail -n1 | tr -d '[:space:]')"
DEPLOY_TX="$(echo "$DEPLOY_OUT" | grep 'Signing transaction:' | grep -oE '[a-f0-9]{64}' | head -n1 || true)"

stellar contract invoke \
  --id "$CID" \
  --source deployer \
  --network testnet \
  -- initialize \
  --admin "$DEPLOYER_ADDR" >/dev/null || true

XLM_SAC="$(stellar contract id asset --asset native --network testnet)"

OUT="$ROOT/deployments/testnet.json"
jq -n \
  --arg cid "$CID" \
  --arg wasm "$WASM_HASH" \
  --arg tx "${DEPLOY_TX:-pending}" \
  --arg sac "$XLM_SAC" \
  '{
    network: "testnet",
    networkPassphrase: "Test SDF Network ; September 2015",
    rpcUrl: "https://soroban-testnet.stellar.org",
    horizonUrl: "https://horizon-testnet.stellar.org",
    contractId: $cid,
    wasmHash: $wasm,
    deployTxHash: $tx,
    nativeXlmSac: $sac,
    demoTxHashes: []
  }' >"$OUT"

cp "$OUT" "$ROOT/web/lib/deployments/testnet.json"
echo "Wrote $OUT"
echo "Contract: https://stellar.expert/explorer/testnet/contract/$CID"