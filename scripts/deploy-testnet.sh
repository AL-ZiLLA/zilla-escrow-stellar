#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/contracts/escrow"

export STELLAR_NETWORK=testnet
export STELLAR_SOROBAN_RPC_URL="${STELLAR_SOROBAN_RPC_URL:-https://soroban-testnet.stellar.org}"

stellar keys generate deployer --network testnet --overwrite 2>/dev/null || true
curl -s "https://friendbot.stellar.org?addr=$(stellar keys address deployer)" >/dev/null

stellar contract build
WASM="target/wasm32v1-none/release/zilla_escrow.wasm"

DEPLOY_OUT=$(stellar contract deploy --wasm "$WASM" --source deployer --network testnet)
echo "$DEPLOY_OUT"