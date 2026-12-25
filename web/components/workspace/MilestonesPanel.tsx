"use client";
import { useState } from "react";
import type { AgreementView } from "@/lib/stellar/backend";
import { ILLUSTRATIVE_MILESTONE_TITLES } from "@/lib/demo/curated-agreements";
import { txUrl } from "@/lib/stellar/explorer";
import { formatXlm, allocation } from "./amounts";

function Split({ amount, bps }: { amount: string; bps: number }) {
  const values = allocation(amount, bps);
  if (!values) return null;
  return (
    <div className="split">
      <div aria-hidden className="split-track">
        <div style={{ width: bps / 100 + "%" }} />
      </div>
      <div>
        <span>Provider · {bps / 100}%</span>
        <strong>{values.provider}</strong>
      </div>
      <div>
        <span>Client · {(10000 - bps) / 100}%</span>
        <strong>{values.client}</strong>
      </div>
    </div>
  );
}

export function MilestonesPanel({
  agreement,
  defaultExpanded = 1,
  illustrative = false,
  proofTxHash,
  splits,
}: {
  agreement: AgreementView;
  defaultExpanded?: number;
  illustrative?: boolean;
  proofTxHash?: string;
  splits: ReadonlyMap<number, number>;
}) {
  const [expanded, setExpanded] = useState<number | null>(defaultExpanded);
  return (
    <section className="milestones" aria-label="Milestones">
      <h2>Milestones</h2>
      {agreement.milestones.map((m) => {
        const title = illustrative
          ? ILLUSTRATIVE_MILESTONE_TITLES[m.index]
          : "Milestone " + (m.index + 1);
        const providerBps = splits.get(m.index);
        const open = expanded === m.index;
        const resolved = m.status === "resolved";
        const released = m.status === "released";
        return (
          <article
            data-milestone={m.index}
            key={m.index}
            className="panel"
            data-resolved={resolved}
          >
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setExpanded(open ? null : m.index)}
            >
              <span className="step">
                {String(m.index + 1).padStart(2, "0")}
              </span>
              <strong>{title}</strong>
              <span>{formatXlm(m.amount)}</span>
              <svg width="22" height="14" viewBox="0 0 22 14" aria-hidden>
                <path
                  d="m2 3 9 8 9-8"
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <div className="outcome">
              {released ? (
                <>
                  <i className="check" />
                  Released
                  {proofTxHash && m.index === 0 && (
                    <a
                      target="_blank"
                      rel="noreferrer"
                      href={txUrl(proofTxHash)}
                    >
                      <svg
                        width="20"
                        height="24"
                        viewBox="0 0 20 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        aria-hidden
                      >
                        <path d="M2 1h10l6 6v16H2zM12 1v7h6M6 12h8M6 17h8" />
                      </svg>
                      View proof ↗
                    </a>
                  )}
                </>
              ) : resolved ? (
                <>
                  <svg
                    width="27"
                    height="27"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    aria-hidden
                  >
                    <path d="m6 4 3-3 11 11-3 3zM4 6l7-6M15 17l7-7M11 10 1 20l2 2 10-10M11 22h12" />
                  </svg>
                  Dispute resolved by arbiter
                </>
              ) : (
                <span className="capitalize">
                  {m.status.replace(/_/g, " ")}
                </span>
              )}
            </div>
            {open &&
              (resolved && providerBps != null ? (
                <Split amount={m.amount} bps={providerBps} />
              ) : (
                <div className="milestone-details">
                  {illustrative && (
                    <p>Illustrative service · Stored Testnet example</p>
                  )}
                  {released && (
                    <p>
                      {m.proofHash
                        ? "Sample proof hash · " + m.proofHash
                        : "Sample proof hash unavailable"}
                    </p>
                  )}
                  {m.dueLedger > 0 && <p>Due ledger {m.dueLedger}</p>}
                  {resolved && <p>Resolution allocation unavailable</p>}
                  {!released && !resolved && !m.dueLedger && (
                    <p>Awaiting ledger details</p>
                  )}
                </div>
              ))}
          </article>
        );
      })}
    </section>
  );
}
