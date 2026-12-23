#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/contracts/escrow"

export STELLAR_NETWORK=testnet
export STELLAR_SOROBAN_RPC_URL="${STELLAR_SOROBAN_RPC_URL:-https://soroban-testnet.stellar.org}"

stellar keys generate deployer --network testnet --overwrite 2>/dev/null || true
DEPLOYER_ADDR="$(stellar keys address deployer)"
curl -sSf "https://friendbot.stellar.org?addr=${DEPLOYER_ADDR}" >/dev/null

stellar contract build
WASM="target/wasm32v1-none/release/zilla_escrow.wasm"
WASM_HASH="$(sha256sum "$WASM" | awk '{print $1}')"

UPLOAD_HASH="$(stellar contract upload --wasm "$WASM" --source deployer --network testnet)"
CID="$(stellar contract deploy --wasm-hash "$UPLOAD_HASH" --source deployer --network testnet)"

stellar contract invoke \
  --id "$CID" \
  --source deployer \
  --network testnet \
  -- initialize \
  --admin "$DEPLOYER_ADDR" >/dev/null || true

XLM_SAC="$(stellar contract id asset --asset native --network testnet)"

DEPLOY_TX="$(stellar tx list --limit 1 --network testnet 2>/dev/null | head -1 || echo "")"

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