#!/usr/bin/env bash
set -euo pipefail

echo "==> Rust targets"
rustup target add wasm32v1-none

echo "==> Stellar CLI (install if missing)"
if ! command -v stellar >/dev/null; then
  echo "Install Stellar CLI: https://developers.stellar.org/docs/tools/cli/install-cli"
  exit 1
fi

echo "==> Node 20+"
node --version

echo "==> Web dependencies"
(cd web && npm ci)

echo "Setup complete."