"use client";

import { useEffect, useId, useRef } from "react";

export function HowItWorksDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      lastFocus.current = document.activeElement as HTMLElement | null;
      closeRef.current?.focus();
    } else {
      lastFocus.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-4" role="presentation">
      <div
        className="max-w-lg rounded-2xl border border-line bg-graphite p-6 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 id={titleId} className="font-display text-[22px] font-extrabold text-white">
          How it works
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-secondary">
          Scope is hashed and accepted, then the client funds each milestone in XLM. The agent submits a proof hash;
          the client releases payment, waits for timeout refund, or opens a dispute the arbiter can split. Every step
          is recorded as a Testnet transaction you can verify independently.
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="mt-6 min-h-11 rounded-lg bg-cta-red px-4 py-2.5 text-[15px] font-semibold text-white transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-vermilion"
        >
          Close
        </button>
      </div>
    </div>
  );
}