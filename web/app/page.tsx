import Link from "next/link";
import { ExplorerStrip } from "@/components/ExplorerStrip";

const STEPS = [
  "Provider publishes scope; client accepts and funds each milestone (native XLM SAC).",
  "Agent posts a proof hash; the on-chain policy gate checks order, proof, and dispute state.",
  "Client releases to provider, or timeout refunds, or arbiter splits a dispute.",
  "Every step appends to a hash-chained audit trail on Stellar testnet.",
];

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="max-w-2xl">
        <p className="text-[13px] font-semibold uppercase tracking-wide text-zilla">Zilla Labs · Full Orbit</p>
        <h1 className="mt-2 text-[32px] font-semibold leading-tight tracking-tight">
          Milestone escrow for agent-run service work on Stellar testnet
        </h1>
        <p className="mt-4 text-[15px] text-secondary">
          Governed escrow for agencies selling AI-delivered work: scope hash, proof gate, release, refund, and
          dispute — with a tamper-evident audit chain.
        </p>
        <Link
          href="/demo?run=auto"
          className="mt-6 inline-flex rounded-md bg-zilla px-5 py-2.5 text-[15px] font-semibold text-white hover:brightness-110"
        >
          Run the demo
        </Link>
      </section>

      <section>
        <h2 className="text-[24px] font-semibold">How it works</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-secondary">
          {STEPS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="text-[24px] font-semibold">Who it&apos;s for</h2>
        <p className="mt-3 max-w-2xl text-secondary">
          Agencies and platforms that sell agent-delivered services and need milestone payments with deliverable
          proofs, deterministic release policy, and dispute handling — without leaving testnet during the hackathon.
        </p>
      </section>

      <ExplorerStrip />

      <section className="rounded-lg border border-border bg-surface p-4 text-[13px] text-secondary">
        <p>
          <strong className="text-primary">Prior work:</strong>{" "}
          <a
            href="https://github.com/AL-ZiLLA/zilla-escrow"
            className="text-funded underline"
            target="_blank"
            rel="noreferrer"
          >
            zilla-escrow
          </a>{" "}
          (Arbitrum/Arc, BSL 1.1) inspired the product concept. This repository is an Apache-2.0 rewrite for
          Stellar — no BSL code was copied.
        </p>
      </section>
    </div>
  );
}