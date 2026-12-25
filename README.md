# zilla-escrow-stellar

**Live demo:** [zilla-escrow-stellar.vercel.app](https://zilla-escrow-stellar.vercel.app/) · **Stored example:** [Agreement #11](https://zilla-escrow-stellar.vercel.app/escrow/11)  
Milestone escrow for agent-run service work ([Stellar Hacks: Full Orbit](https://dorahacks.io/hackathon/stellar-hacks-full-orbit)). Testnet only · Apache-2.0.

## Run from repo root (judges)

```bash
cd web && npm ci && cp .env.example .env.local && npm run dev
```

Open `/demo?run=auto` or `/` → **Run Testnet demo**. Friendbot funds four ephemeral Testnet accounts — network access required for the live contract path.

## Live vs simulated vs unfinished

| Path | When | Evidence |
|------|------|----------|
| **Live Soroban testnet** | `NEXT_PUBLIC_CONTRACT_ID` + `NEXT_PUBLIC_XLM_SAC_ADDRESS` in `web/.env.local` (see `deployments/testnet.json`) | Real tx hashes → Stellar Expert; contract `CBXIHFKTPZWGFSUGIIBSSMGZA22KA5M62JIPPZHQSF6NPBZEVEETRODW` |
| **Simulated** | Contract env unset | Full UI flow; rows labeled **Simulated demo — not on-chain** |
| **Claimable fallback** | `NEXT_PUBLIC_ESCROW_BACKEND=claimable` | Scripted path; dispute skip noted in audit |
| **Unfinished** | Policy FAIL illustration | **Simulated missing-proof example** only — not an on-chain failure |

## Verify independently

- `/verify` — contract, WASM, deploy/init txs, curated Agreement #11 anchors  
- `/escrow/{id}` — read-only workspace + transaction receipts  
- `/api/health` — testnet configuration snapshot

## Prior work

[zilla-escrow](https://github.com/AL-ZiLLA/zilla-escrow) (Arbitrum/Arc, BSL 1.1) inspired the product concept. This repository is an eligible-period Apache-2.0 Stellar implementation — no BSL code was copied.

## Contract

```bash
cd contracts/escrow && stellar contract build && cargo test
```

Never commit secrets. Run gitleaks before push.