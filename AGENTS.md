# Zilla Escrow Stellar — agent quickstart

For live Testnet, open the hosted app and select Run Testnet demo. Local setup defaults to simulation. Before starting the dev server, set NEXT_PUBLIC_CONTRACT_ID and NEXT_PUBLIC_XLM_SAC_ADDRESS in web/.env.local from contractId and nativeXlmSac in deployments/testnet.json for live Testnet.

From the **repository root**:

```bash
cd web && npm ci && cp .env.example .env.local
npm run dev
```

Then open `/demo?run=auto` or **Run Testnet demo** on `/`.

Contract check:

```bash
cd contracts/escrow && stellar contract build && cargo test
```

Never commit secrets. Run gitleaks before push.
