"use client";

import { useEffect } from "react";
import { VaultCraft } from "./VaultCraft";

export type VaultPose = "exploded" | "running" | "settled";
export type VaultMotionCue =
  | "idle"
  | "intro"
  | "run_accept"
  | "fund_pulse"
  | "proof_orbit"
  | "close_900";

/** Vault stage: SVG craft only (no WebGL canvas bleed). */
export function VaultScene({
  pose,
  motionCue = "idle",
  compact = false,
  className = "",
  onReady,
  stage = "obsidian",
}: {
  pose: VaultPose;
  motionCue?: VaultMotionCue;
  compact?: boolean;
  className?: string;
  onReady?: () => void;
  stage?: "obsidian" | "graphite";
}) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  void stage;

  const hero = stage === "obsidian";

  return (
    <div
      className={`relative isolate ${hero ? "overflow-visible" : "overflow-hidden"} ${className}`}
      data-testid="vault-scene"
    >
      <VaultCraft
        pose={pose}
        motionCue={motionCue}
        compact={compact}
        stage={stage}
        className="h-full w-full max-w-none"
      />
    </div>
  );
}