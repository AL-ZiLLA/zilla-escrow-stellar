"use client";

const CALLOUTS = [
  { id: "scope", label: "01 SCOPE", anchorY: 22, targetY: 20 },
  { id: "proof", label: "02 PROOF", anchorY: 48, targetY: 48 },
  { id: "release", label: "03 RELEASE", anchorY: 72, targetY: 70 },
] as const;

/** Silver elbow leaders + labels on the RIGHT of the vault (homepage). */
export function VaultCallouts({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <svg
      className="pointer-events-none absolute inset-0 z-[3] h-full w-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden
    >
      {CALLOUTS.map((c) => {
        const labelX = 92;
        const elbowX = 72;
        const anchorX = 58;
        return (
          <g key={c.id}>
            <polyline
              points={`${anchorX},${c.anchorY} ${elbowX},${c.anchorY} ${elbowX},${c.targetY} ${labelX - 4},${c.targetY}`}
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
    <ul className="pointer-events-none absolute inset-0 z-[4] m-0 list-none p-0 font-mono text-[12px] tracking-wide text-secondary sm:text-[13px]">
      <li className="absolute right-[2%] top-[18%] whitespace-nowrap">
        <span className="text-white/90">•</span> /—— 01 SCOPE
      </li>
      <li className="absolute right-[2%] top-[44%] whitespace-nowrap">
        <span className="text-white/90">•</span> /—— 02 PROOF
      </li>
      <li className="absolute right-[2%] top-[68%] whitespace-nowrap">
        <span className="text-white/90">•</span> /—— 03 RELEASE
      </li>
    </ul>
  );
}