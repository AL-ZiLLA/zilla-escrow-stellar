# Zilla Escrow Stellar — agent quickstart

One-command demo (after `cd web && npm ci`):

```bash
cd web && npm run dev
```

Then open `/demo?run=auto` or click **Run demo** in the header.

Contract check:

```bash
cd contracts/escrow && stellar contract build && cargo test
```

Never commit secrets. Run gitleaks before push.