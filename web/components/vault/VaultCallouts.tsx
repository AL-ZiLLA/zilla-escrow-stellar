"use client";

const CALLOUTS = [
  { id: "scope", label: "01 SCOPE", anchorY: 22, targetY: 20 },
  { id: "proof", label: "02 PROOF", anchorY: 48, targetY: 48 },
  { id: "release", label: "03 RELEASE", anchorY: 72, targetY: 70 },
] as const;

/** Silver elbow leaders on md+ (homepage). */
export function VaultCallouts({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <svg
      className="pointer-events-none absolute inset-0 z-[3] hidden h-full w-full md:block"
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
    >
      {CALLOUTS.map((c) => {
        const lineEndX = 70;
        const elbowX = 72;
        const anchorX = 58;
        return (
          <g key={c.id}>
            <polyline
              points={`${anchorX},${c.anchorY} ${elbowX},${c.anchorY} ${elbowX},${c.targetY} ${lineEndX},${c.targetY}`}
              fill="none"
              stroke="#C3C5CA"
              strokeWidth="0.4"
              strokeOpacity="0.9"
            />
            <circle cx={anchorX} cy={c.anchorY} r="0.9" fill="#FAFAFA" />
          </g>
        );
      })}
    </svg>
  );
}

export function VaultCalloutLabels({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <ul className="pointer-events-none absolute inset-0 z-[4] m-0 hidden list-none p-0 font-mono text-[12px] tracking-wide text-secondary md:block sm:text-[13px]">
      <li className="absolute right-[2%] top-[18%] whitespace-nowrap text-white/90">01 SCOPE</li>
      <li className="absolute right-[2%] top-[44%] whitespace-nowrap text-white/90">02 PROOF</li>
      <li className="absolute right-[2%] top-[68%] whitespace-nowrap text-white/90">03 RELEASE</li>
    </ul>
  );
}

/** Compact legend below vault on mobile. */
export function VaultCalloutMobileLegend({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <p className="pointer-events-none mt-3 mb-8 text-center font-mono text-[11px] tracking-wide text-secondary md:hidden">
      01 SCOPE · 02 PROOF · 03 RELEASE
    </p>
  );
}