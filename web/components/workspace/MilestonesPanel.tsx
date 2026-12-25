"use client";

import { useState } from "react";
import type { AgreementView } from "@/lib/stellar/backend";
import { ILLUSTRATIVE_MILESTONE_TITLES } from "@/lib/demo/curated-agreements";
import { txUrl } from "@/lib/stellar/explorer";

function formatXlm(amount: string): string {
  const n = amount.replace(/0+$/, "").replace(/\.$/, "");
  return n.includes(".") ? `${n} XLM` : `${n} XLM`;
}

export function MilestonesPanel({
  agreement,
  defaultExpanded = 1,
  illustrative = false,
  proofTxHash,
}: {
  agreement: AgreementView;
  defaultExpanded?: number;
  illustrative?: boolean;
  proofTxHash?: string;
}) {
  const [expanded, setExpanded] = useState<number | null>(defaultExpanded);

  return (
    <section className="min-w-0 space-y-3" aria-label="Milestones">
      <h2 className="font-display text-[26px] font-extrabold text-white max-md:text-[20px]">Milestones</h2>
      {agreement.milestones.map((m) => {
        const title = illustrative ? ILLUSTRATIVE_MILESTONE_TITLES[m.index] : `Milestone ${m.index + 1}`;
        const isOpen = expanded === m.index;
        const showSplit = m.status === "resolved" && m.index === 1;
        const released = m.status === "released";
        const resolved = m.status === "resolved";

        return (
          <article
            key={m.index}
            className={`rounded-2xl border border-line bg-graphite/40 ${m.index === 1 && (resolved || showSplit) ? "border-l-[3px] border-l-vermilion" : ""}`}
          >
            <button
              type="button"
              className="flex w-full min-h-11 items-center gap-3 px-4 py-3 text-left"
              aria-expanded={isOpen}
              onClick={() => setExpanded(isOpen ? null : m.index)}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-raised text-[15px] font-bold text-white">
                {String(m.index + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-[17px] font-semibold text-white">{title}</span>
              </span>
              <span className="shrink-0 tabular-nums text-[15px] text-secondary">{formatXlm(m.amount)}</span>
              <span className="w-6 shrink-0 text-center text-secondary" aria-hidden>
                {isOpen ? "∧" : "∨"}
              </span>
            </button>
            <div className="border-t border-line/60 px-4 pb-3 pt-2">
              {released && (
                <p className="flex flex-wrap items-center gap-2 text-[14px] text-mint">
                  <span>✓ Released</span>
                  {proofTxHash && (
                    <>
                      <span className="text-line">|</span>
                      <a href={txUrl(proofTxHash)} className="underline" target="_blank" rel="noreferrer">
                        View proof ↗
                      </a>
                    </>
                  )}
                </p>
              )}
              {resolved && (
                <p className="flex items-center gap-1 text-[14px] text-mint">
                  <span aria-hidden>⚖</span> Dispute resolved by arbiter
                </p>
              )}
              {!released && !resolved && (
                <p className="text-[14px] text-secondary capitalize">{m.status.replace(/_/g, " ")}</p>
              )}
            </div>
            {isOpen && showSplit && (
              <div className="border-t border-line px-4 pb-4 pt-3">
                <div className="h-2 w-full overflow-hidden rounded-full bg-line/50">
                  <div className="flex h-full w-full">
                    <div className="h-full w-[60%] bg-vermilion" />
                    <span className="w-px bg-ink" />
                    <div className="h-full w-[40%] bg-secondary/60" />
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-4 text-[13px] text-white">
                  <div>
                    <p className="text-secondary">
                      <span className="inline-block h-1.5 w-1.5 rounded-full bg-vermilion" /> Provider · 60%
                    </p>
                    <p className="font-display text-[20px] font-extrabold tabular-nums">3 XLM</p>
                  </div>
                  <div>
                    <p className="text-secondary">
                      <span className="inline-block h-1.5 w-1.5 rounded-full bg-secondary" /> Client · 40%
                    </p>
                    <p className="font-display text-[20px] font-extrabold tabular-nums">2 XLM</p>
                  </div>
                </div>
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}