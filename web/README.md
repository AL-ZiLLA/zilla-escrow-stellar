# Zilla Escrow web

Next.js App Router UI for **Zilla Escrow on Stellar** (testnet only).

## Setup

```bash
cp .env.example .env.local
npm ci
npm run dev
```

Required public env:

- `NEXT_PUBLIC_STELLAR_NETWORK=testnet` (build fails on `PUBLIC`)
- `NEXT_PUBLIC_CONTRACT_ID` — from `deployments/testnet.json` after `./scripts/deploy-testnet.sh`
- `NEXT_PUBLIC_XLM_SAC_ADDRESS` — native XLM SAC on testnet (written by deploy script)
- `NEXT_PUBLIC_ESCROW_BACKEND=soroban` or `claimable` for fallback UI

## Scripts

- `npm run dev` — local demo at `/demo?run=auto`
- `npm run build` / `npm run lint` / `npm run typecheck`
- `npm run test:e2e` — Playwright (starts dev server in CI)