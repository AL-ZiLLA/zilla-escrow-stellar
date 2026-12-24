"use client";

import { useState } from "react";
import type { AgreementView, MilestoneStatus } from "@/lib/stellar/backend";
import { ILLUSTRATIVE_MILESTONE_TITLES } from "@/lib/demo/curated-agreements";
import { txUrl } from "@/lib/stellar/explorer";

function statusLabel(status: MilestoneStatus): { text: string; tone: "mint" | "amber" | "soft" } {
  switch (status) {
    case "released":
      return { text: "Released", tone: "mint" };
    case "resolved":
      return { text: "Dispute resolved by arbiter", tone: "mint" };
    case "refunded":
      return { text: "Refunded", tone: "mint" };
    case "disputed":
      return { text: "Disputed", tone: "amber" };
    case "funded":
    case "proof_submitted":
      return { text: "Funded — awaiting action", tone: "amber" };
    default:
      return { text: status.replace("_", " "), tone: "amber" };
  }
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
        const st = statusLabel(m.status);
        const isOpen = expanded === m.index;
        const terminal = m.status === "released" || m.status === "resolved" || m.status === "refunded";
        const showSplit = m.status === "resolved" && m.index === 1;
        return (
          <article
            key={m.index}
            className={`rounded-2xl border border-line bg-graphite/60 ${m.index === 1 && terminal ? "border-l-[3px] border-l-vermilion" : ""}`}
          >
            <button
              type="button"
              className="flex w-full min-h-11 items-start gap-3 px-4 py-4 text-left"
              aria-expanded={isOpen}
              onClick={() => setExpanded(isOpen ? null : m.index)}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-raised text-[15px] font-bold text-white">
                {String(m.index + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-[18px] font-semibold text-white">{title}</span>
                  <span className="tabular-nums text-[16px] text-secondary">{m.amount.replace(/0+$/, "").replace(/\.$/, "")} XLM</span>
                </span>
                <span
                  className={`mt-1 flex items-center gap-1 text-[14px] ${
                    st.tone === "mint" ? "text-mint" : st.tone === "amber" ? "text-amber" : "text-soft-red"
                  }`}
                >
                  {st.tone === "mint" && <span aria-hidden>✓</span>}
                  {st.text}
                </span>
              </span>
              <span className="text-secondary" aria-hidden>
                {isOpen ? "▲" : "▼"}
              </span>
            </button>
            {isOpen && (
              <div className="border-t border-line px-4 pb-4 pt-2 text-[14px] text-secondary">
                {m.index === 0 && m.status === "released" && proofTxHash && (
                  <a href={txUrl(proofTxHash)} className="text-mint underline" target="_blank" rel="noreferrer">
                    View proof ↗
                  </a>
                )}
                {illustrative && (
                  <p className="text-[12px] text-muted">Illustrative service names for the stored Testnet example.</p>
                )}
                {showSplit && (
                  <div className="mt-4 space-y-2">
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-line/40">
                      <div className="flex h-full w-full">
                        <div className="h-full w-[60%] bg-vermilion" />
                        <span className="w-[2px] bg-ink" />
                        <div className="h-full w-[40%] bg-secondary/70" />
                      </div>
                    </div>
                    <p className="flex flex-wrap gap-4 text-[13px] text-white">
                      <span>
                        <span className="inline-block h-2 w-2 rounded-full bg-vermilion" /> Provider · 60% / 3 XLM
                      </span>
                      <span>
                        <span className="inline-block h-2 w-2 rounded-full bg-secondary" /> Client · 40% / 2 XLM
                      </span>
                    </p>
                  </div>
                )}
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}