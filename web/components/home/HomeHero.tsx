"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import {
  VaultCalloutLabels,
  VaultCalloutMobileLegend,
  VaultCallouts,
} from "@/components/vault/VaultCallouts";
import { agreementFinancials } from "@/lib/demo/escrow-metrics";
import { curatedAgreement11View } from "@/lib/demo/curated-agreements";

const VaultScene = dynamic(() => import("@/components/vault/VaultScene").then((m) => m.VaultScene), {
  ssr: false,
  loading: () => <div className="aspect-square max-h-[360px] w-full animate-pulse bg-transparent" />,
});

export function HomeHero() {
  const example = curatedAgreement11View();
  const fin = agreementFinancials(example);

  return (
    <div
      className="home-fold flex min-w-0 flex-col pb-4"
      style={{ minHeight: "min(857px, calc(100vh - 84px))", maxHeight: "857px" }}
    >
      <section className="grid min-h-0 flex-1 min-w-0 grid-cols-1 items-center gap-4 lg:grid-cols-[minmax(0,52%)_1fr] lg:gap-2">
        <div className="min-w-0 pt-2 lg:pt-4">
          <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-secondary">
            <span className="h-px w-8 bg-vermilion" aria-hidden />
            Milestone escrow
          </p>
          <h1 className="font-display mt-2 text-[clamp(2.25rem,5.2vw,5.75rem)] font-extrabold leading-[0.92] tracking-[-0.055em]">
            <span className="block text-white">AI delivers.</span>
            <span className="block text-white">You control</span>
            <span className="block text-vermilion">the payout.</span>
          </h1>
          <p className="mt-4 max-w-xl text-[16px] leading-snug text-secondary lg:text-[18px]">
            Fund milestones in XLM. Review proof of work.
            <br />
            Release payment or resolve a dispute.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              href="/demo?run=auto"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-cta-red px-5 py-2.5 text-[15px] font-semibold text-white transition hover:brightness-110"
            >
              <span aria-hidden>▶</span> Run Testnet demo
            </Link>
            <Link href="/escrow/11" className="min-h-11 text-[15px] font-semibold text-white underline-offset-4 hover:underline">
              Inspect agreement ↗
            </Link>
          </div>
          <p className="mt-2 text-[13px] text-secondary">About 1 min · No wallet needed · No real funds</p>
        </div>
        <div className="mt-6 w-full min-w-0 shrink-0 md:mt-0">
          <div className="relative h-[260px] w-full overflow-visible md:min-h-[300px] md:h-[min(400px,40vh)] lg:min-h-[340px]">
            <VaultScene pose="exploded" motionCue="intro" stage="obsidian" className="h-full w-full" />
            <VaultCallouts visible />
            <VaultCalloutLabels visible />
          </div>
          <VaultCalloutMobileLegend visible />
        </div>
      </section>

      <section className="mt-6 min-w-0 shrink-0 rounded-2xl border border-line bg-graphite/50 px-4 py-4 sm:mt-auto sm:px-5">
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mint/20 text-mint" aria-hidden>
              ✓
            </span>
            <div>
              <p className="text-[14px] font-semibold text-mint">
                Settled <span className="font-normal text-secondary">· Stored Testnet example</span>
              </p>
              <p className="font-display text-[17px] font-extrabold text-white">Agreement #11</p>
            </div>
          </div>
          <dl className="grid min-w-0 grid-cols-3 gap-3 sm:gap-6 sm:border-l sm:border-line/60 sm:pl-6">
            {[
              { l: "Funded", v: `${fin.fundedNum} XLM` },
              { l: "To provider", v: `${fin.providerNum} XLM` },
              { l: "To client", v: `${fin.clientNum} XLM` },
            ].map((x) => (
              <div key={x.l} className="min-w-0">
                <dt className="text-[11px] text-secondary">{x.l}</dt>
                <dd className="font-display text-[20px] font-extrabold tabular-nums text-white sm:text-[22px]">{x.v}</dd>
              </div>
            ))}
          </dl>
          <Link
            href="/escrow/11#receipts"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-line px-4 text-[13px] font-semibold text-white hover:bg-raised"
          >
            View 8 transactions ↗
          </Link>
        </div>
      </section>
    </div>
  );
}