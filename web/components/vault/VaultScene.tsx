"use client";

import { useEffect, useRef, useState } from "react";
import type * as THREE_NS from "three";
import { VaultCraft } from "./VaultCraft";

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
  stage = "obsidian",
}: {
  pose: VaultPose;
  motionCue?: VaultMotionCue;
  compact?: boolean;
  className?: string;
  onReady?: () => void;
  /** obsidian = no card; graphite = blend into workspace panel */
  stage?: "obsidian" | "graphite";
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglLayer, setWebglLayer] = useState(false);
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
        return;
      }

      try {
        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
        });
        const gl = renderer.getContext();
        if (!gl || gl.isContextLost()) {
          renderer.dispose();
          return;
        }
      } catch {
        return;
      }

      const w = mount.clientWidth || 400;
      const h = mount.clientHeight || 400;
      const scene = new THREE.Scene();

      const envScene = new THREE.Scene();
      const envLight1 = new THREE.DirectionalLight(0xffffff, 1.5);
      envLight1.position.set(1, 1, 1);
      envScene.add(envLight1);
      const envLight2 = new THREE.DirectionalLight(0xff8076, 0.4);
      envLight2.position.set(-1, 0.5, 0.5);
      envScene.add(envLight2);
      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader();
        scene.environment = pmrem.fromScene(envScene, 0.04).texture;
        pmrem.dispose();
      } catch {
        /* environment optional */
      }

      const camera = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 2000);
      camera.position.set(280, 380, 800);
      camera.lookAt(60, 20, 0);

      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
      renderer.setClearColor(0x000000, 0);
      mount.appendChild(renderer.domElement);
      setWebglLayer(true);

      const group = new THREE.Group();
      group.rotation.y = -0.55;
      scene.add(group);

      const lidTex = brushedLidTexture(THREE);
      const rounded = roundedSquareShape(THREE, 70, 6);
      const extrude = { depth: 16, bevelEnabled: true, bevelThickness: 2, bevelSize: 2, bevelSegments: 2 };
      const lidGeo = new THREE.ExtrudeGeometry(rounded, extrude);

      const lid = new THREE.Mesh(
        lidGeo,
        new THREE.MeshStandardMaterial({
          map: lidTex,
          metalness: 0.72,
          roughness: 0.28,
          color: 0xd8dbe0,
        }),
      );
      lid.rotation.x = -Math.PI / 2;
      lid.position.y = 92;
      group.add(lid);

      const glass = new THREE.Mesh(
        new THREE.ExtrudeGeometry(roundedSquareShape(THREE, 56, 4), { depth: 48, bevelEnabled: true, bevelThickness: 1, bevelSize: 1, bevelSegments: 1 }),
        new THREE.MeshPhysicalMaterial({
          color: 0xff392d,
          metalness: 0.15,
          roughness: 0.2,
          transmission: 0.35,
          thickness: 6,
          transparent: true,
          opacity: 0.88,
          envMapIntensity: 1.2,
        }),
      );
      glass.rotation.x = -Math.PI / 2;
      glass.position.y = 42;
      group.add(glass);

      const core = new THREE.Mesh(
        new THREE.BoxGeometry(44, 8, 44),
        new THREE.MeshStandardMaterial({ color: 0xff392d, emissive: 0xff392d, emissiveIntensity: 0.7 }),
      );
      core.position.y = 42;
      group.add(core);

      const base = new THREE.Mesh(
        new THREE.ExtrudeGeometry(roundedSquareShape(THREE, 74, 6), { depth: 20, bevelEnabled: true, bevelThickness: 2, bevelSize: 2, bevelSegments: 2 }),
        new THREE.MeshStandardMaterial({ map: lidTex, metalness: 0.65, roughness: 0.35, color: 0x8a9099 }),
      );
      base.rotation.x = -Math.PI / 2;
      base.position.y = -18;
      group.add(base);

      let closeStart = 0;
      let pulseT = 0;

      const targets = () => {
        if (pose === "exploded" && motionCue !== "close_900") return { lid: 92, glass: 42 };
        if (pose === "settled" || compact || motionCue === "close_900") return { lid: 38, glass: 22 };
        return { lid: 68, glass: 32 };
      };

      const animate = (now: number) => {
        if (disposed) return;
        frame = requestAnimationFrame(animate);
        const t = targets();

        if (motionCue === "close_900" && closeStart === 0) closeStart = now;
        if (motionCue === "close_900" && closeStart > 0) {
          const p = Math.min(1, (now - closeStart) / 900);
          const ease = 1 - Math.pow(1 - p, 3);
          lid.position.y = 92 + (t.lid - 92) * ease;
          glass.position.y = 42 + (t.glass - 42) * ease;
        } else {
          lid.position.y += (t.lid - lid.position.y) * 0.12;
          glass.position.y += (t.glass - glass.position.y) * 0.12;
        }

        if (motionCue === "fund_pulse") {
          pulseT += 0.06;
          (core.material as THREE_NS.MeshStandardMaterial).emissiveIntensity = 0.4 + Math.sin(pulseT) * 0.35;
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
        setWebglLayer(false);
      };
    })();

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [compact, motionCue, onReady, pose, reducedMotion]);

  return (
    <div
      className={`relative ${stage === "obsidian" ? "bg-transparent" : "bg-transparent"} ${className}`}
      data-testid="vault-scene"
    >
      <VaultCraft pose={pose} motionCue={motionCue} compact={compact} className="relative z-[1]" />
      {!reducedMotion && (
        <div
          ref={mountRef}
          className={`pointer-events-none absolute inset-0 z-[2] ${webglLayer ? "opacity-95" : "opacity-0"}`}
          data-testid="vault-canvas"
          aria-hidden
        />
      )}
    </div>
  );
}

function roundedSquareShape(THREE: typeof THREE_NS, half: number, r: number) {
  const s = new THREE.Shape();
  const k = half - r;
  s.moveTo(-k, -half);
  s.lineTo(k, -half);
  s.quadraticCurveTo(half, -half, half, -k);
  s.lineTo(half, k);
  s.quadraticCurveTo(half, half, k, half);
  s.lineTo(-k, half);
  s.quadraticCurveTo(-half, half, -half, k);
  s.lineTo(-half, -k);
  s.quadraticCurveTo(-half, -half, -k, -half);
  return s;
}

function brushedLidTexture(THREE: typeof THREE_NS) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grd = ctx.createLinearGradient(0, 0, size, size);
  grd.addColorStop(0, "#3d424d");
  grd.addColorStop(0.5, "#1a1d24");
  grd.addColorStop(1, "#2e333d");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, size, size);
  for (let i = -size; i < size * 2; i += 3) {
    ctx.strokeStyle = `rgba(255,255,255,${0.03 + Math.random() * 0.04})`;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }
  ctx.fillStyle = "#FAFAFA";
  ctx.beginPath();
  ctx.moveTo(88, 118);
  ctx.lineTo(128, 88);
  ctx.lineTo(168, 118);
  ctx.lineTo(152, 132);
  ctx.lineTo(104, 132);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}