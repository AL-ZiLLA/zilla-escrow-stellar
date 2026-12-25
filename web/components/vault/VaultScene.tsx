"use client";

import { useEffect, useRef } from "react";
import type { buildVault } from "./scene";

export type VaultPose = "exploded" | "running" | "settled";
export type VaultMotionCue =
  | "idle"
  | "intro"
  | "run_accept"
  | "fund_pulse"
  | "proof_orbit"
  | "close_900";
type Cue = { pose: VaultPose; motionCue: VaultMotionCue };

const durations = {
  idle: 0,
  intro: 600,
  run_accept: 320,
  fund_pulse: 520,
  proof_orbit: 420,
  close_900: 900,
};

export function VaultScene({
  pose,
  motionCue = "idle",
  receiptKey,
  stage = "obsidian",
}: {
  pose: VaultPose;
  motionCue?: VaultMotionCue;
  receiptKey?: string;
  stage?: "obsidian" | "graphite";
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const played = useRef(new Set<string>());
  const play = useRef<(next: Cue) => void>(() => {});
  const hero = stage === "obsidian";
  const poster = hero ? "open" : pose === "settled" ? "closed" : "running";

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let vault: ReturnType<typeof buildVault> | undefined;
    let current: Cue | undefined;
    let dead = false,
      frame = 0,
      time = 0,
      visible = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    function paint() {
      cancelAnimationFrame(frame);
      if (!visible || !vault || !current || dead) return;
      const { pose, motionCue } = current;
      const ms = reduced.matches ? Infinity : performance.now() - time;
      const animating = ms < durations[motionCue];
      vault.draw(pose, animating ? motionCue : "idle", ms);
      el!.dataset.render = "webgl";
      el!.dataset.motion = animating ? motionCue : "idle";
      if (animating) frame = requestAnimationFrame(paint);
    }
    play.current = (next) => {
      current = next;
      time = performance.now();
      paint();
    };
    const resize = new ResizeObserver(paint);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      paint();
    });
    function lost() {
      cancelAnimationFrame(frame);
      vault?.dispose();
      vault = undefined;
      el!.dataset.render = "poster";
    }
    resize.observe(el);
    observer.observe(el);
    reduced.addEventListener("change", paint);
    el.addEventListener("webglcontextlost", lost);
    import("./scene")
      .then(({ buildVault }) => {
        if (
          dead ||
          !el.getContext("webgl2", {
            alpha: true,
            antialias: true,
            powerPreference: "low-power",
          })
        )
          return;
        vault = buildVault(el, hero);
        if (current?.motionCue === "intro") time = performance.now();
        paint();
      })
      .catch(lost);
    return () => {
      dead = true;
      resize.disconnect();
      observer.disconnect();
      reduced.removeEventListener("change", paint);
      el.removeEventListener("webglcontextlost", lost);
      cancelAnimationFrame(frame);
      vault?.dispose();
    };
  }, [hero]);
  useEffect(() => {
    const key =
      receiptKey && motionCue !== "idle" ? receiptKey + motionCue : null;
    const replay = key && played.current.has(key);
    if (key) played.current.add(key);
    play.current({ pose, motionCue: replay ? "idle" : motionCue });
  }, [pose, motionCue, receiptKey]);

  return (
    <div
      className={"vault-scene " + poster}
      data-testid="vault-scene"
      aria-hidden="true"
    >
      <canvas ref={canvas} data-testid="vault-craft" data-pose={pose} />
    </div>
  );
}
