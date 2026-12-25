import Link from "next/link";
import { VaultScene } from "@/components/vault/VaultScene";
import { agreementFinancials } from "@/lib/demo/escrow-metrics";
import {
  curatedAgreement11View,
  AGREEMENT_11_CHAIN_EVENTS,
} from "@/lib/demo/curated-agreements";

export function HomeHero() {
  const example = curatedAgreement11View();
  const fin = agreementFinancials(example);
  const url = "/escrow/" + example.id;
  return (
    <div className="home-fold">
      <section className="hero">
        <div className="pitch">
          <p className="eyebrow">Milestone escrow</p>
          <h1>
            AI delivers.
            <br />
            You control
            <br />
            <span>the payout.</span>
          </h1>
          <p className="intro">
            Fund milestones in XLM. Review proof of work.
            <br />
            Release payment or resolve a dispute.
          </p>
          <div className="launch">
            <Link href="/demo?run=auto" className="primary-action">
              <span aria-hidden>▶</span> Run Testnet demo
            </Link>
            <Link href={url}>Inspect agreement ↗</Link>
          </div>
          <p className="helper">
            About 1 min · No wallet needed · No real funds
          </p>
        </div>
        <div className="hero-art">
          <VaultScene pose="exploded" motionCue="intro" />
          <ol className="leaders">
            {["Scope", "Proof", "Release"].map((label, i) => (
              <li key={label}>
                <svg viewBox="0 0 120 44" aria-hidden>
                  <path
                    d="M4 40 57 4H116"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    fill="none"
                  />
                  <circle cx="4" cy="40" r="3.2" fill="currentColor" />
                </svg>
                0{i + 1} {label}
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="stored panel" aria-label="Stored Testnet example">
        <div>
          <p>
            <i className="check" /> Settled{" "}
            <small>Stored Testnet example</small>
          </p>
          <h2>Agreement #{example.id}</h2>
        </div>
        <dl>
          {[
            ["Funded", fin.fundedNum],
            ["To provider", fin.providerNum],
            ["To client", fin.clientNum],
          ].map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value} XLM</dd>
            </div>
          ))}
        </dl>
        <Link className="outline-action" href={url + "#receipts"}>
          View {AGREEMENT_11_CHAIN_EVENTS.length} transactions ↗
        </Link>
      </section>
    </div>
  );
}
