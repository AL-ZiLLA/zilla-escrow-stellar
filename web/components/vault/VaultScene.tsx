"use client";
/* eslint-disable @next/next/no-img-element -- static SVG fallback when WebGL unavailable */

import { useEffect, useRef, useState } from "react";
import type * as THREE_NS from "three";

export type VaultPose = "exploded" | "running" | "settled";
export type VaultMotionCue =
  | "idle"
  | "intro"
  | "run_accept"
  | "fund_pulse"
  | "proof_orbit"
  | "close_900";

export function VaultScene({
  pose,
  motionCue = "idle",
  compact = false,
  className = "",
  onReady,
}: {
  pose: VaultPose;
  motionCue?: VaultMotionCue;
  compact?: boolean;
  className?: string;
  onReady?: () => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglOk, setWebglOk] = useState(true);
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (reducedMotion) return;
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let renderer: THREE_NS.WebGLRenderer | null = null;
    let frame = 0;

    let cleanup: (() => void) | undefined;

    void (async () => {
      let THREE: typeof THREE_NS;
      try {
        THREE = await import("three");
      } catch {
        setWebglOk(false);
        return;
      }

      const w = mount.clientWidth || 400;
      const h = mount.clientHeight || 400;
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 2000);
      camera.position.set(320, 420, 800);
      camera.lookAt(80, 40, 0);

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
      renderer.setClearColor(0x000000, 0);
      mount.appendChild(renderer.domElement);

      const ambient = new THREE.AmbientLight(0xffffff, 0.35);
      scene.add(ambient);
      const key = new THREE.DirectionalLight(0xffffff, 1.1);
      key.position.set(-200, 400, 300);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xff8076, 0.45);
      rim.position.set(300, 100, 200);
      scene.add(rim);

      const group = new THREE.Group();
      group.rotation.y = -0.55;
      scene.add(group);

      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(140, 18, 140),
        new THREE.MeshStandardMaterial({ color: 0x1a1c22, metalness: 0.85, roughness: 0.35 }),
      );
      lid.position.y = 92;
      group.add(lid);

      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(116, 56, 116),
        new THREE.MeshPhysicalMaterial({
          color: 0xff392d,
          metalness: 0.1,
          roughness: 0.15,
          transmission: 0.55,
          thickness: 8,
          transparent: true,
          opacity: 0.72,
        }),
      );
      glass.position.y = 42;
      group.add(glass);

      const core = new THREE.Mesh(
        new THREE.BoxGeometry(48, 24, 48),
        new THREE.MeshStandardMaterial({ color: 0xff392d, emissive: 0xff392d, emissiveIntensity: 0.65 }),
      );
      core.position.y = 42;
      group.add(core);

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(150, 22, 150),
        new THREE.MeshStandardMaterial({ color: 0x101114, metalness: 0.7, roughness: 0.5 }),
      );
      base.position.y = -18;
      group.add(base);

      const orbitMat = new THREE.LineBasicMaterial({ color: 0xc3c5ca, transparent: true, opacity: 0.55 });
      const orbitPoints = new THREE.EllipseCurve(0, 0, 120, 72, 0, Math.PI * 2)
        .getPoints(64)
        .map((p) => new THREE.Vector3(p.x, -50, p.y));
      const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPoints);
      const orbit = new THREE.LineLoop(orbitGeo, orbitMat);
      group.add(orbit);

      let closeStart = 0;
      const introStart = performance.now();
      let pulseT = 0;

      const targetOffsets = () => {
        if (pose === "exploded" && motionCue !== "close_900") return { lid: 92, glass: 42 };
        if (pose === "settled" || motionCue === "close_900") return { lid: 38, glass: 20 };
        return { lid: 70, glass: 30 };
      };

      const animate = (now: number) => {
        if (disposed) return;
        frame = requestAnimationFrame(animate);
        const targets = targetOffsets();

        if (motionCue === "close_900" && closeStart === 0) closeStart = now;
        if (motionCue === "close_900" && closeStart > 0) {
          const t = Math.min(1, (now - closeStart) / 900);
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          lid.position.y = 92 + (targets.lid - 92) * ease;
          glass.position.y = 42 + (targets.glass - 42) * ease;
          orbitMat.opacity = 0.55 * (1 - ease);
        } else if (reducedMotion || pose === "settled") {
          lid.position.y = targets.lid;
          glass.position.y = targets.glass;
        } else if (pose === "exploded") {
          const intro = Math.min(1, (now - introStart) / 600);
          lid.position.y = 92;
          glass.position.y = 42;
          group.rotation.y = -0.55 + Math.sin(now * 0.0004) * 0.02 * intro;
        } else {
          lid.position.y += (targets.lid - lid.position.y) * 0.08;
          glass.position.y += (targets.glass - glass.position.y) * 0.08;
        }

        if (motionCue === "fund_pulse") {
          pulseT += 0.05;
          const em = 0.45 + Math.sin(pulseT) * 0.35;
          (core.material as THREE_NS.MeshStandardMaterial).emissiveIntensity = em;
        } else if (pose === "settled") {
          (core.material as THREE_NS.MeshStandardMaterial).emissiveIntensity = 0.35;
        }

        renderer!.render(scene, camera);
      };

      frame = requestAnimationFrame(animate);
      onReady?.();

      const onResize = () => {
        const nw = mount.clientWidth || w;
        const nh = mount.clientHeight || h;
        renderer!.setSize(nw, nh);
        camera.left = -nw / 2;
        camera.right = nw / 2;
        camera.top = nh / 2;
        camera.bottom = -nh / 2;
        camera.updateProjectionMatrix();
      };
      window.addEventListener("resize", onResize);

      cleanup = () => {
        disposed = true;
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", onResize);
        renderer?.dispose();
        mount.innerHTML = "";
      };
    })();

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [compact, motionCue, onReady, pose, reducedMotion]);

  const poster = pose === "settled" || compact ? "settled" : "open";

  return (
    <div className={`relative ${className}`} aria-hidden={webglOk}>
      {!webglOk && (
        <img
          src={poster === "settled" ? "/vault-settled.svg" : "/vault-open.svg"}
          alt=""
          className="h-full w-full object-contain"
        />
      )}
      {webglOk && !reducedMotion && (
        <div ref={mountRef} className="h-full w-full min-h-[200px]" data-testid="vault-canvas" />
      )}
      {(reducedMotion || !webglOk) && (
        <div
          className="flex h-full min-h-[200px] items-center justify-center"
          data-testid="vault-static-fallback"
        >
          <div
            className={`relative h-40 w-40 rounded-lg border border-line/60 bg-graphite ${
              poster === "settled" ? "shadow-[0_0_24px_rgba(255,57,45,0.35)]" : "shadow-[0_0_40px_rgba(255,57,45,0.2)]"
            }`}
          >
            <div className="absolute inset-x-4 top-3 h-3 rounded-sm bg-gradient-to-b from-[#2a2d35] to-[#101114]" />
            <div className="absolute inset-x-6 top-10 h-16 rounded bg-vermilion/30 ring-1 ring-vermilion/50" />
            <div className="absolute inset-x-3 bottom-3 h-4 rounded-sm bg-[#1a1c22]" />
          </div>
        </div>
      )}
    </div>
  );
}