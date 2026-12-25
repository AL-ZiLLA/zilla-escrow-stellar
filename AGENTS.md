# Zilla Escrow Stellar — agent quickstart

From the **repository root**:

```bash
cd web && npm ci && cp .env.example .env.local && npm run dev
```

Then open `/demo?run=auto` or **Run Testnet demo** on `/`.

Contract check:

```bash
cd contracts/escrow && stellar contract build && cargo test
```

Never commit secrets. Run gitleaks before push.