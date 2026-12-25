"use client";

import { useEffect, useRef } from "react";
import type { VaultMotionCue, VaultPose } from "./VaultScene";

/**
 * High-craft isometric vault — always visible (WebGL enhancement layers on top when available).
 */
/** Full exploded art fits in this viewBox (lid, glass, base, orbit, glow padding). */
const VIEW_BOX = "12 -10 376 372";

export function VaultCraft({
  pose,
  motionCue = "idle",
  compact = false,
  className = "",
  stage = "graphite",
}: {
  pose: VaultPose;
  motionCue?: VaultMotionCue;
  compact?: boolean;
  className?: string;
  stage?: "obsidian" | "graphite";
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (motionCue !== "close_900" || reducedMotion) return;
    const el = rootRef.current;
    if (!el) return;
    el.classList.add("vault-close-900");
    const t = window.setTimeout(() => el.classList.remove("vault-close-900"), 900);
    return () => window.clearTimeout(t);
  }, [motionCue, reducedMotion]);

  const settled = pose === "settled" || compact;
  const exploded = pose === "exploded" && !settled;
  const hero = stage === "obsidian" && !compact;

  return (
    <div
      ref={rootRef}
      className={`vault-craft relative mx-auto w-full ${
        hero ? "max-w-none overflow-visible" : "max-w-[420px] overflow-hidden"
      } ${className}`}
      data-testid="vault-craft"
      data-pose={pose}
      style={hero ? undefined : { aspectRatio: "1 / 1" }}
    >
      <div
        className="absolute inset-0"
        style={{
          background: "radial-gradient(ellipse 55% 22% at 50% 88%, rgba(255,57,45,0.38) 0%, transparent 70%)",
        }}
        aria-hidden
      />
      <svg
        viewBox={VIEW_BOX}
        preserveAspectRatio="xMidYMid meet"
        className={`relative z-[1] h-full w-full ${hero ? "overflow-visible" : "overflow-hidden"}`}
        aria-hidden
      >
        <defs>
          <linearGradient id="vault-titanium" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3a3f4a" />
            <stop offset="45%" stopColor="#1a1d24" />
            <stop offset="100%" stopColor="#2e333d" />
          </linearGradient>
          <linearGradient id="vault-titanium-bevel" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#c3c5ca" stopOpacity="0.55" />
            <stop offset="35%" stopColor="#1a1c22" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="vault-glass" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ff8076" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#ff392d" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#d72b22" stopOpacity="0.65" />
          </linearGradient>
          <filter id="vault-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="8" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Orbital ring */}
        <ellipse
          cx="200"
          cy="278"
          rx="148"
          ry="44"
          fill="none"
          stroke="#47494F"
          strokeWidth="1.2"
          opacity="0.85"
        />
        {[0.15, 0.42, 0.68, 0.88].map((t) => (
          <circle
            key={t}
            cx={200 + Math.cos(t * Math.PI * 2) * 148}
            cy={278 + Math.sin(t * Math.PI * 2) * 44}
            r="4"
            fill="#FF392D"
            filter="url(#vault-glow)"
          />
        ))}

        <g className={settled ? "vault-stack-settled" : exploded ? "vault-stack-exploded" : "vault-stack-running"}>
          {/* Base */}
          <g className="vault-part vault-base">
            <path
              d="M95 248 L200 198 L305 248 L305 278 L200 328 L95 278 Z"
              fill="url(#vault-titanium)"
              stroke="#47494F"
              strokeWidth="1"
            />
            <path d="M95 248 L200 198 L305 248" fill="none" stroke="url(#vault-titanium-bevel)" strokeWidth="2" />
            {[
              [108, 262],
              [292, 262],
              [108, 292],
              [292, 292],
            ].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill="#2a2d35" stroke="#8b95a3" strokeWidth="1" />
            ))}
          </g>

          {/* Glass + core */}
          <g className="vault-part vault-glass">
            {exploded &&
              [118, 152, 282, 152].map((x) => (
                <line key={x} x1={x} y1={155} x2={x} y2={228} stroke="#FF392D" strokeWidth="1.5" opacity="0.75" />
              ))}
            <path
              d="M120 175 L200 135 L280 175 L280 238 L200 278 L120 238 Z"
              fill="url(#vault-glass)"
              stroke="#FF392D"
              strokeWidth="1.2"
              opacity="0.92"
            />
            <path
              d="M155 200 L200 175 L245 200 L245 230 L200 255 L155 230 Z"
              fill="#FF392D"
              filter="url(#vault-glow)"
              opacity="0.95"
            />
          </g>

          {/* Lid */}
          <g className="vault-part vault-lid">
            <path
              d="M88 118 L200 62 L312 118 L312 148 L200 204 L88 148 Z"
              fill="url(#vault-titanium)"
              stroke="#47494F"
              strokeWidth="1"
            />
            <path d="M88 118 L200 62 L312 118" fill="none" stroke="#FAFAFA" strokeOpacity="0.35" strokeWidth="2" />
            <path
              d="M168 106 H232 V116 H190 L232 138 V148 H168 V138 H210 L168 116 Z"
              fill="#FAFAFA"
              opacity="0.98"
            />
          </g>
        </g>
      </svg>
    </div>
  );
}