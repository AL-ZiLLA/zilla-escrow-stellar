export type VaultPose = "exploded" | "running" | "settled";

// Keep the existing demo producer's close_900 signal compatible. The renderer
// owns timing, and an explicit replay never goes through the transaction path.
export const durations = {
  idle: 0,
  intro: 1300,
  run_accept: 1450,
  scope: 1500,
  fund_pulse: 1650,
  proof_orbit: 1850,
  release: 1450,
  dispute: 1700,
  seal: 3200,
};
export type SceneCue = keyof typeof durations;
export type VaultMotionCue = SceneCue | "close_900";

function smooth(t: number, start: number, end: number) {
  const f = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return f * f * (3 - 2 * f);
}

// The base stays put. Glass must clear the descending lid even at low fps.
export function sealMotion(ms: number) {
  return {
    glass: smooth(ms, 320, 1450),
    lid: smooth(ms, 1100, 2320),
    pull: smooth(ms, 0, 650) * (1 - smooth(ms, 2350, 3070)),
    wire: 1 - smooth(ms, 480, 1460),
    seam: smooth(ms, 2180, 2940),
    light: smooth(ms, 140, 820) * (1 - smooth(ms, 2220, 3120)),
  };
}

export function eventCue(action: string | undefined): SceneCue {
  switch (action) {
    case "created":
      return "run_accept";
    case "accepted":
      return "scope";
    case "funded":
      return "fund_pulse";
    case "proof":
      return "proof_orbit";
    case "released":
      return "release";
    case "disputed":
      return "dispute";
    default:
      return "idle";
  }
}
