"use client";

import { useEffect, useRef } from "react";
import type { buildVault } from "./scene";
import {
  durations,
  type SceneCue,
  type VaultMotionCue,
  type VaultPose,
} from "./motion";
export type { VaultMotionCue, VaultPose } from "./motion";

type Cue = {
  pose: VaultPose;
  motionCue: VaultMotionCue;
  receiptKey?: string;
  active: boolean;
};

export function VaultScene({
  pose,
  motionCue = "idle",
  receiptKey,
  stage = "obsidian",
  active = false,
  outcome,
}: {
  pose: VaultPose;
  motionCue?: VaultMotionCue;
  receiptKey?: string;
  stage?: "obsidian" | "graphite";
  active?: boolean;
  outcome?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const play = useRef<(next: Cue) => void>(() => {});
  const control = useRef<(command: "toggle" | "replay" | "skip") => void>(
    () => {},
  );
  const hero = stage === "obsidian";
  const poster = hero ? "open" : pose === "settled" ? "closed" : "running";

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const root = el.closest<HTMLElement>(".vault-scene")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const seen = new Set<string>();
    let vault: ReturnType<typeof buildVault> | undefined;
    let current: Cue | undefined;
    let cue: SceneCue = "idle";
    let dead = false,
      frame = 0,
      elapsed = 0,
      clock = 0,
      last = 0,
      visible = true,
      paused = false,
      manual = false;
    try {
      paused = sessionStorage.getItem("vault-paused") === "yes";
    } catch {}
    const stopped = () => (paused && !manual) || reduced.matches;

    function showcase(mode: "live" | "replay" | "off") {
      if (root.dataset.showcase !== mode) root.dataset.showcase = mode;
    }
    function draw(now: number, force = false) {
      cancelAnimationFrame(frame);
      const seal = cue === "seal";
      if (
        dead ||
        !current ||
        !vault ||
        document.hidden ||
        (!visible && !seal)
      ) {
        last = 0;
        return;
      }
      // Use a visible clock. Loading, tab suspension and scrolling must not
      // spend the close before the first visible WebGL frame.
      const delta = last ? Math.max(0, now - last) : 0;
      const ambient =
        !stopped() && current.pose !== "settled" && (hero || current.active);
      if (!force && cue === "idle" && ambient && delta < 1000 / 30 - 1) {
        frame = requestAnimationFrame(tick);
        return;
      }
      last = now;
      if (!stopped()) {
        clock += delta;
        elapsed += delta;
      }
      if (stopped() || elapsed >= durations[cue]) {
        manual = false;
        cue = "idle";
        showcase("off");
      }
      if (cue === "seal" && root.dataset.showcase === "off") showcase("live");
      if (cue === "seal") {
        const opacity = Math.min(
          1,
          elapsed / 220,
          (durations.seal - elapsed) / 300,
        );
        root.style.setProperty("--spot-opacity", String(opacity));
      }
      vault.draw(current.pose, cue, elapsed, clock, ambient);
      const name = cue === "idle" && ambient ? "ambient" : cue;
      if (el!.dataset.motion !== name) el!.dataset.motion = name;
      if (el!.dataset.render !== "webgl") el!.dataset.render = "webgl";
      if (ambient || cue !== "idle") frame = requestAnimationFrame(tick);
      else last = 0;
    }
    function tick(now: number) {
      draw(now);
    }
    function paint() {
      draw(performance.now(), true);
    }
    function start(next: SceneCue, replay = false) {
      manual = replay;
      cue = stopped() ? "idle" : next;
      elapsed = 0;
      last = 0;
      showcase(cue === "seal" && vault ? (replay ? "replay" : "live") : "off");
      paint();
    }
    play.current = (next) => {
      current = next;
      labelControl();
      const signal = next.motionCue === "close_900" ? "seal" : next.motionCue;
      const key =
        next.receiptKey && signal !== "idle" ? next.receiptKey + signal : null;
      if (key && seen.has(key)) {
        start("idle");
        return;
      }
      if (key) seen.add(key);
      start(signal);
    };
    function labelControl() {
      root.dataset.paused = String(paused);
      const toggle = root.querySelector<HTMLButtonElement>(".vault-toggle");
      const label = paused ? "Resume vault animation" : "Pause vault animation";
      toggle?.setAttribute("aria-label", label);
      toggle?.setAttribute("title", label);
    }
    function syncMotion() {
      labelControl();
      if (stopped()) start("idle");
      else paint();
    }
    control.current = (command) => {
      if (command === "toggle") {
        paused = !paused;
        try {
          sessionStorage.setItem("vault-paused", paused ? "yes" : "no");
        } catch {}
        syncMotion();
      } else if (command === "replay" && current?.pose === "settled") {
        start("seal", true);
      } else if (command === "skip") start("idle");
    };
    function onKey(event: KeyboardEvent) {
      if (cue === "seal" && (event.key === "Escape" || event.key === "Tab"))
        start("idle");
    }
    function lost() {
      cancelAnimationFrame(frame);
      showcase("off");
      el!.dataset.render = "poster";
      el!.dataset.motion = "idle";
      vault?.dispose();
      vault = undefined;
    }
    const resize = new ResizeObserver(paint);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      paint();
    });
    syncMotion();
    resize.observe(el);
    observer.observe(root);
    document.addEventListener("visibilitychange", paint);
    document.addEventListener("keydown", onKey);
    reduced.addEventListener("change", syncMotion);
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
        paint();
      })
      .catch(lost);
    return () => {
      dead = true;
      resize.disconnect();
      observer.disconnect();
      document.removeEventListener("visibilitychange", paint);
      document.removeEventListener("keydown", onKey);
      reduced.removeEventListener("change", syncMotion);
      el.removeEventListener("webglcontextlost", lost);
      cancelAnimationFrame(frame);
      vault?.dispose();
    };
  }, [hero]);

  useEffect(() => {
    play.current({ pose, motionCue, receiptKey, active });
  }, [pose, motionCue, receiptKey, active]);

  return (
    <div className={"vault-scene " + poster} data-testid="vault-scene">
      <div className="vault-stage">
        <canvas
          ref={canvas}
          data-testid="vault-craft"
          data-pose={pose}
          aria-hidden="true"
        />
        {outcome && (
          <>
            <div className="vault-caption" aria-hidden="true">
              <span className="vault-live">Stellar Testnet</span>
              <span className="vault-repeat">Motion replay</span>
              <strong>
                <i className="check" />
                {outcome}
              </strong>
            </div>
            <button
              type="button"
              className="vault-skip"
              aria-label="Skip vault animation"
              onClick={() => control.current("skip")}
            >
              <span>Skip ›</span>
            </button>
          </>
        )}
      </div>
      {(hero || active) && (
        <button
          type="button"
          className="vault-tool vault-toggle"
          aria-label="Pause vault animation"
          onClick={() => control.current("toggle")}
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="currentColor"
            aria-hidden
          >
            <path className="pause-symbol" d="M6 4h4v16H6zM14 4h4v16h-4z" />
            <path className="play-symbol" d="M6 3v18l15-9z" />
          </svg>
        </button>
      )}
      {outcome && (
        <button
          type="button"
          className="vault-tool vault-replay"
          title="Replay vault close"
          aria-label="Replay vault close"
          onClick={() => control.current("replay")}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M3.5 11a8.5 8.5 0 1 1 2 7M3.5 5v6H10" />
          </svg>
          Replay
        </button>
      )}
    </div>
  );
}
