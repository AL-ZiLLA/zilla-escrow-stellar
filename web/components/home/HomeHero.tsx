"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { VaultCalloutLabels, VaultCallouts } from "@/components/vault/VaultCallouts";
import { agreementFinancials } from "@/lib/demo/escrow-metrics";
import { curatedAgreement11View } from "@/lib/demo/curated-agreements";

const VaultScene = dynamic(() => import("@/components/vault/VaultScene").then((m) => m.VaultScene), {
  ssr: false,
  loading: () => <div className="aspect-square min-h-[280px] animate-pulse rounded-xl bg-graphite" />,
});

export function HomeHero() {
  const example = curatedAgreement11View();
  const fin = agreementFinancials(example);

  return (
    <div className="min-w-0 space-y-10 pb-8">
      <section className="grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,700px)_1fr] lg:gap-4">
        <div className="min-w-0 px-[2%] pt-6 lg:pt-10">
          <p className="flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.2em] text-secondary">
            <span className="h-px w-8 bg-vermilion" aria-hidden />
            Milestone escrow
          </p>
          <h1 className="font-display mt-4 text-[clamp(2.5rem,7vw,6.5rem)] font-extrabold leading-[0.92] tracking-[-0.055em]">
            <span className="block text-white">AI delivers.</span>
            <span className="block text-white">You control</span>
            <span className="block text-vermilion">the payout.</span>
          </h1>
          <p className="mt-8 max-w-xl text-[18px] leading-relaxed text-secondary lg:text-[20px]">
            Fund milestones in XLM. Review proof of work.
            <br />
            Release payment or resolve a dispute.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/demo?run=auto"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-cta-red px-6 py-3 text-[16px] font-semibold text-white transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-vermilion"
            >
              <span aria-hidden>▶</span> Run Testnet demo
            </Link>
            <Link
              href="/escrow/11"
              className="min-h-11 text-[16px] font-semibold text-white underline-offset-4 hover:underline"
            >
              Inspect agreement ↗
            </Link>
          </div>
          <p className="mt-4 text-[14px] text-secondary">About 1 min · No wallet needed · No real funds</p>
        </div>
        <div className="relative min-h-[320px] w-full min-w-0 lg:min-h-[520px]">
          <VaultScene pose="exploded" motionCue="intro" className="h-full w-full min-h-[300px]" />
          <VaultCallouts visible />
          <VaultCalloutLabels visible />
        </div>
      </section>

      <section className="min-w-0 rounded-2xl border border-line bg-graphite/40 px-4 py-5 sm:px-6">
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mint/20 text-mint" aria-hidden>
              ✓
            </span>
            <div>
              <p className="text-[14px] font-semibold text-mint">
                Settled <span className="font-normal text-secondary">· Stored Testnet example</span>
              </p>
              <p className="font-display text-[18px] font-extrabold text-white">Agreement #11</p>
            </div>
          </div>
          <dl className="grid min-w-0 grid-cols-3 gap-4 sm:border-l sm:border-line/60 sm:pl-6">
            {[
              { l: "Funded", v: `${fin.fundedNum} XLM` },
              { l: "To provider", v: `${fin.providerNum} XLM` },
              { l: "To client", v: `${fin.clientNum} XLM` },
            ].map((x) => (
              <div key={x.l} className="min-w-0">
                <dt className="text-[12px] text-secondary">{x.l}</dt>
                <dd className="font-display text-[22px] font-extrabold tabular-nums text-white">{x.v}</dd>
              </div>
            ))}
          </dl>
          <Link
            href="/escrow/11#receipts"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-line px-4 text-[14px] font-semibold text-white hover:bg-raised"
          >
            View 8 transactions ↗
          </Link>
        </div>
      </section>
    </div>
  );
}