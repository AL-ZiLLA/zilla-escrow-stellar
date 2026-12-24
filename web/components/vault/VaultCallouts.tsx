"use client";

const CALLOUTS = [
  { id: "scope", label: "01 SCOPE", x1: "12%", y1: "22%", x2: "38%", y2: "18%" },
  { id: "proof", label: "02 PROOF", x1: "10%", y1: "48%", x2: "36%", y2: "48%" },
  { id: "release", label: "03 RELEASE", x1: "14%", y1: "72%", x2: "40%", y2: "70%" },
] as const;

export function VaultCallouts({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden
    >
      {CALLOUTS.map((c) => (
        <g key={c.id}>
          <polyline
            points={`${c.x1},${c.y1} ${c.x2},${c.y1} ${c.x2},${c.y2}`}
            fill="none"
            stroke="#C3C5CA"
            strokeWidth="0.35"
            strokeOpacity="0.85"
          />
          <circle cx={c.x2} cy={c.y2} r="0.8" fill="#FAFAFA" />
        </g>
      ))}
    </svg>
  );
}

export function VaultCalloutLabels({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <ul className="absolute inset-0 m-0 list-none p-0 font-mono text-[13px] tracking-wide text-secondary sm:text-[14px]">
      <li className="absolute left-[4%] top-[18%]">01 SCOPE</li>
      <li className="absolute left-[3%] top-[44%]">02 PROOF</li>
      <li className="absolute left-[5%] top-[68%]">03 RELEASE</li>
    </ul>
  );
}