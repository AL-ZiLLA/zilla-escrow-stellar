# zilla-escrow-stellar

**Zilla Escrow on Stellar** — milestone escrow for agent-run service work ([Stellar Hacks: Full Orbit](https://dorahacks.io/hackathon/stellar-hacks-full-orbit)).  
Testnet only · Apache-2.0 · Fresh implementation (no BSL `zilla-escrow` code).

## What it is

Providers and clients agree on scope; the client funds milestones in **native XLM (SAC)** on Soroban testnet; an agent posts proof hashes; a **deterministic policy gate** (proof, order, dispute, due-date rules) controls release; timeouts refund; an arbiter can split disputes. Events form a **hash-chained audit trail** (SHA-256 `event_head` on-chain).

## Who it's for

Agencies and platforms that sell **AI-agent-delivered services** and need milestone payments with deliverable proofs, deterministic release policy, and dispute handling—without pretending testnet funds are production money.

## Market fit

| Buyer | Pain | Zilla Escrow answer |
|--------|------|---------------------|
| AI service agencies | Clients delay pay until subjective “done” | Milestone funding + proof hash + policy gate |
| Agent orchestration platforms | Need auditable handoffs | Hash-chained events + explorer links |
| Ops / finance | Disputes on partial delivery | Timeout refund + arbiter split |

## Architecture

```mermaid
flowchart LR
  subgraph Web["web/ Next.js"]
    Demo["DemoWorkspace"]
    API["/api/health · /api/demo/fund"]
    Backend["EscrowBackend"]
  end
  subgraph Chain["Soroban testnet"]
    Contract["contracts/escrow"]
    SAC["Native XLM SAC"]
  end
  Demo --> Backend
  Backend -->|invoke / simulate| Contract
  Contract --> SAC
  API --> Friendbot["Friendbot fund"]
```

## Demo modes (judges)

| Mode | When | What you see |
|------|------|----------------|
| **Simulated (default)** | `NEXT_PUBLIC_CONTRACT_ID` unset in `web/.env.local` | Full 2-click judge flow completes offline: SHA-256 audit chain, policy gate, role buttons. Rows show **“Simulated demo — not on-chain”** — no explorer links. |
| **Live Soroban testnet** | `NEXT_PUBLIC_CONTRACT_ID` + `NEXT_PUBLIC_XLM_SAC_ADDRESS` set (from `deployments/testnet.json`) | Same UI; writes invoke the deployed contract. Real tx hashes link to **Stellar Expert**. Milestone 2 uses a **short due-ledger offset** (`NEXT_PUBLIC_DEMO_REFUND_DUE_LEDGER_OFFSET`, default `3`) so timeout refund can be verified on-chain after a few ledgers. |
| **Claimable fallback** | `NEXT_PUBLIC_ESCROW_BACKEND=claimable` | Scripted fallback only; dispute arbitration is skipped with a labeled audit note. |

You can judge immediately in simulated mode, then flip env vars and redeploy to verify the same flow on-chain.

## Demo script (judges)

1. `cd web && npm ci && cp .env.example .env.local && npm run dev`
2. Open `/demo?run=auto` — Friendbot funds four ephemeral roles, runs create → accept → fund → proof → policy → release → dispute → split (or claimable skip).
3. Audit rows link to **Stellar Expert** only when a real testnet hash exists; otherwise **“Simulated demo — not on-chain”**.
4. `/verify` lists contract ID, WASM hash, deploy tx from `deployments/testnet.json` (when deployed).

## Network (locked)

| Setting | Value |
|--------|--------|
| Passphrase | `Test SDF Network ; September 2015` |
| Soroban RPC | `https://soroban-testnet.stellar.org` |
| Horizon | `https://horizon-testnet.stellar.org` |
| Friendbot | `https://friendbot.stellar.org` |

Build and runtime **refuse `PUBLIC` / mainnet** (`next.config.ts` + blocking layout).

## How to run

```bash
./scripts/setup.sh
./scripts/deploy-testnet.sh   # writes deployments/testnet.json + native XLM SAC
cd web && cp .env.example .env.local
# Set NEXT_PUBLIC_CONTRACT_ID and NEXT_PUBLIC_XLM_SAC_ADDRESS from deployments/testnet.json
npm run dev
```

Contract tests & WASM:

```bash
cd contracts/escrow && cargo test && stellar contract build
```

## Prior work

Inspired by [zilla-escrow](https://github.com/AL-ZiLLA/zilla-escrow) (Arbitrum/Arc, **BSL 1.1**). Not included; all code here is new under Apache-2.0.

## Unfinished / honest

- **Varial/Freighter** wallet connect — stretch (Demo Mode is primary).
- **Testnet USDC SAC** — stretch; native XLM SAC is default.
- **Dec 25, 6:00 PM MT** — fallback gate to Claimable Balances if Soroban path blocked (`NEXT_PUBLIC_ESCROW_BACKEND=claimable`).

## License

Apache-2.0 — see [LICENSE](LICENSE).

_Stellar testnet only. Demo data is fictional. No real funds._