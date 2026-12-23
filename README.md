# zilla-escrow-stellar

**Zilla Escrow on Stellar** — milestone escrow for agent-run service work (Stellar Hacks: Full Orbit).  
Testnet only · Apache-2.0 · Fresh implementation (no BSL `zilla-escrow` code).

## What it is

Providers and clients agree on scope; the client funds milestones in **native XLM (SAC)** on Soroban testnet; an agent posts proof hashes; a **deterministic policy gate** controls release; timeouts refund; an arbiter can split disputes. Events form a **hash-chained audit trail**.

## Who it's for

Agencies and platforms selling AI-agent-delivered services that need milestone payments with proofs and dispute handling.

## Prior work

The product idea continues [zilla-escrow](https://github.com/AL-ZiLLA/zilla-escrow) (Arbitrum/Arc, **BSL 1.1**). That codebase is **not** included here — everything in this repo is newly written under Apache-2.0.

## Network (locked)

| Setting | Value |
|--------|--------|
| Passphrase | `Test SDF Network ; September 2015` |
| Soroban RPC | `https://soroban-testnet.stellar.org` |
| Horizon | `https://horizon-testnet.stellar.org` |
| Friendbot | `https://friendbot.stellar.org` |

If `NEXT_PUBLIC_STELLAR_NETWORK` is `PUBLIC` / `mainnet`, the app **refuses to start**.

## How to run

```bash
./scripts/setup.sh
cd web && cp .env.example .env.local && npm run dev
```

Open [http://localhost:3000/demo?run=auto](http://localhost:3000/demo?run=auto) for the one-click demo (Friendbot-funded ephemeral keys in `sessionStorage`).

### Contract

```bash
cd contracts/escrow
stellar contract build
cargo test   # via stellar toolchain in CI
```

Testnet deploy: `./scripts/deploy-testnet.sh` (writes `deployments/testnet.json`).

### Health

`GET /api/health` → `{ network: "testnet", backend, contractId }`.

## Unfinished / honest list (Pass 1)

- **Testnet contract ID** — deploy targeted Dec 25; UI demo simulates the full flow until `NEXT_PUBLIC_CONTRACT_ID` is set.
- **Live Soroban writes from the browser** — Pass 2 wiring to deployed contract.
- **Varial/Freighter** wallet connect — stretch; Demo Mode is primary.
- **Testnet USDC SAC** — stretch; native XLM SAC is default.
- **Playwright E2E** — scheduled Dec 26.

## License

Apache-2.0 — see [LICENSE](LICENSE).

_Stellar testnet only. Demo data is fictional. No real funds._