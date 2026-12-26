# zilla-escrow-stellar

Agencies can pay for an AI-generated data export while holding payment for a disputed report. Zilla Escrow handles each milestone separately in XLM on Stellar Testnet.

Milestone escrow for agent-run service work ([Stellar Hacks: Full Orbit](https://dorahacks.io/hackathon/stellar-hacks-full-orbit)). Testnet only · Apache-2.0.

## Proof

- **Live app:** [zilla-escrow-stellar.vercel.app](https://zilla-escrow-stellar.vercel.app/)
- **Stored Agreement #11 (eight clickable receipts):** [zilla-escrow-stellar.vercel.app/escrow/11#receipts](https://zilla-escrow-stellar.vercel.app/escrow/11#receipts)
- **Verification page:** [zilla-escrow-stellar.vercel.app/verify](https://zilla-escrow-stellar.vercel.app/verify)
- **Soroban Testnet Contract:** [`CBXIHFKTPZWGFSUGIIBSSMGZA22KA5M62JIPPZHQSF6NPBZEVEETRODW`](https://stellar.expert/explorer/testnet/contract/CBXIHFKTPZWGFSUGIIBSSMGZA22KA5M62JIPPZHQSF6NPBZEVEETRODW)
- **Filmed #107 Dispute Resolution Tx:** [Stellar Expert](https://stellar.expert/explorer/testnet/tx/505e65dc32e712f605b5f3c9e554016717d2da43ba6a9471df05eca8d2567b60)
- **Filmed #109 Timeout Refund Tx:** [Stellar Expert](https://stellar.expert/explorer/testnet/tx/ab72543581d956fec9caed9e8d89e4c5b7d2a1206d432b932e76f127fec2d24a)

The live run shows individual receipts. Reopened agreements may show only an on-chain summary. Agreement #11 preserves eight linked receipts.

## Run from repo root (judges)

For live Testnet, open the hosted app and select Run Testnet demo. Local setup defaults to simulation. Before starting the dev server, set NEXT_PUBLIC_CONTRACT_ID and NEXT_PUBLIC_XLM_SAC_ADDRESS in web/.env.local from contractId and nativeXlmSac in deployments/testnet.json for live Testnet.

```bash
cd web && npm ci && cp .env.example .env.local
npm run dev
```

Friendbot funds four ephemeral Testnet accounts — network access required for the live contract path.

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
