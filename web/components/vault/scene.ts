import * as T from "three";
import { finish } from "./materials";
import type { VaultMotionCue, VaultPose } from "./VaultScene";

const tau = 2 * Math.PI;
function plate(size: number, height: number, radius: number, bevel: number) {
  const a = size / 2 - bevel;
  const b = a - radius;
  const shape = new T.Shape();
  shape.moveTo(-b, -a);
  shape.lineTo(b, -a);
  shape.absarc(b, -b, radius, -tau / 4, 0, false);
  shape.lineTo(a, b);
  shape.absarc(b, b, radius, 0, tau / 4, false);
  shape.lineTo(-b, a);
  shape.absarc(-b, b, radius, tau / 4, tau / 2, false);
  shape.lineTo(-a, -b);
  shape.absarc(-b, -b, radius, tau / 2, tau * 0.75, false);
  const mesh = new T.ExtrudeGeometry(shape, {
    depth: height - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 6,
    curveSegments: 22,
    steps: 1,
  });
  return mesh.center().rotateX(-Math.PI / 2);
}

function metalParts() {
  const lid = new T.Mesh(
    plate(4.3, 0.56, 0.34, 0.046),
    finish("lid", 4.3, 0.56, 0.386),
  );
  const base = new T.Mesh(
    plate(4.3, 0.54, 0.34, 0.046),
    finish("base", 4.3, 0.54, 0.386),
  );
  const bolt = new T.Group();
  const chrome = new T.MeshStandardMaterial({
    color: 0xbfb8b3,
    roughness: 0.29,
    metalness: 0.57,
  });
  const black = new T.MeshBasicMaterial({ color: 0x150d10 });
  const rim = new T.Mesh(new T.TorusGeometry(0.144, 0.024, 10, 40), chrome);
  rim.rotation.x = Math.PI / 2;
  bolt.add(
    rim,
    new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.03, 32), black),
  );
  const head = new T.Mesh(
    new T.CylinderGeometry(0.103, 0.12, 0.049, 24),
    chrome,
  );
  head.position.y = 0.02;
  const recess = new T.Mesh(
    new T.CylinderGeometry(0.058, 0.058, 0.01, 6),
    black,
  );
  recess.position.y = 0.045;
  bolt.add(head, recess);
  for (const x of [-1.78, 1.78])
    for (const z of [-1.78, 1.78]) {
      const screw = bolt.clone();
      screw.position.set(x, 0.277, z);
      base.add(screw);
    }

  // A separate inlaid lightning mark on the horizontal lid, facing the camera.
  const z = new T.Shape();
  z.moveTo(-1.38, 0.57);
  z.lineTo(1.5, 1.12);
  z.lineTo(0.016, -0.24);
  z.lineTo(1.13, -0.36);
  z.lineTo(-1.49, -1.15);
  z.lineTo(-0.02, 0.31);
  z.closePath();
  const mark = new T.Mesh(
    new T.ExtrudeGeometry(z, {
      depth: 0.008,
      bevelSize: 0.012,
      bevelThickness: 0.006,
      bevelSegments: 3,
    }),
    new T.MeshBasicMaterial({ color: 0xffffff }),
  );
  mark.geometry.rotateX(-Math.PI / 2);
  mark.rotation.y = 1.08;
  mark.position.y = 0.29;
  lid.add(mark);
  return { lid, base };
}

function glow(size: number, intensity: number) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      color: 0xff2410,
      opacity: intensity,
    }),
  );
  sprite.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      "diffuseColor.a *= exp(-24.*dot(vUv-.5,vUv-.5));",
    );
  };
  sprite.material.defines = { USE_UV: "" };
  sprite.scale.setScalar(size);
  return sprite;
}

function orbit(
  scene: T.Scene,
  tilt: number,
  skew: number,
  radius: number,
  phases: number[],
) {
  const group = new T.Group();
  group.rotation.order = "YXZ";
  group.rotation.y = 0.9;
  group.rotation.z = skew;
  const point = (t: number) =>
    new T.Vector3(
      radius * Math.cos(t),
      tilt * Math.sin(t),
      radius * Math.sin(t),
    );
  const ring = new T.BufferGeometry().setFromPoints(
    Array.from({ length: 241 }, (_, i) => point((i * tau) / 240)),
  );
  group.add(
    new T.Line(
      ring,
      new T.LineBasicMaterial({
        color: 0xafa2a0,
        transparent: true,
        opacity: 0.35,
      }),
    ),
  );
  const pins = phases.map((phase) => {
    const dot = new T.Mesh(
      new T.SphereGeometry(0.027, 12, 8),
      new T.MeshBasicMaterial({ color: 0xffeee2 }),
    );
    dot.position.copy(point(phase));
    dot.add(glow(0.32, 1), glow(0.11, 1));
    group.add(dot);
    return dot;
  });
  scene.add(group);
  return (progress: number, center: number, inward: number, reveal: number) => {
    group.scale.setScalar(1 - inward * 0.09);
    pins.forEach((pin, i) =>
      pin.scale.setScalar(ease(reveal, i * 80, i * 80 + 140)),
    );
    group.position.y = center;
    pins[0].position.copy(point(phases[0] + tau * progress));
  };
}

function ease(t: number, start: number, end: number) {
  const f = T.MathUtils.clamp((t - start) / (end - start), 0, 1);
  return 1 - Math.pow(1 - f, 3);
}

export function buildVault(
  canvas: HTMLCanvasElement,
  hero: boolean,
  pixelRatio = window.devicePixelRatio,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0, 0);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-5, 5, 4, -4, 0.1, 80);
  camera.position.set(15.65, 10.22, 12.46);
  camera.lookAt(0, 0, 0);
  const { lid, base } = metalParts();
  const glass = new T.Mesh(
    plate(4.12, 0.78, 0.33, 0.06),
    finish("glass", 4.12, 0.78, 0.39),
  );
  const core = new T.Mesh(
    plate(1.9, 0.38, 0.13, 0.035),
    new T.MeshBasicMaterial({ color: 0xff2b08 }),
  );
  const coreEdge = new T.Mesh(
    plate(1.96, 0.046, 0.14, 0.012),
    new T.MeshBasicMaterial({ color: 0xfff2d7 }),
  );
  coreEdge.position.y = 0.143;
  glass.add(core, coreEdge, glow(4.1, 0.46));
  const key = new T.DirectionalLight(0xfff8ff, 4);
  key.position.set(-2, 4, 1);
  scene.add(
    lid,
    glass,
    base,
    key,
    new T.HemisphereLight(0xffeeee, 0xb1170b, 1.9),
  );
  const guides = new T.Group();
  const wire = new T.MeshBasicMaterial({ color: 0xff3721, transparent: true });
  for (const x of [-1.88, 1.88])
    for (const z of [-1.88, 1.88]) {
      const guide = new T.Mesh(
        new T.CylinderGeometry(0.006, 0.006, 1, 8),
        wire,
      );
      guide.position.set(x, 0, z);
      guides.add(guide);
    }
  scene.add(guides);
  const spin = orbit(scene, 0.01, 0.36, 4.23, [-2.02, 0.61, 2.47]);
  const ring = orbit(scene, 0.75, -0.33, 4.24, [-0.24, 2.9]);
  const scale = Math.min(pixelRatio || 1, 2);
  let width = 0,
    height = 0;
  function draw(pose: VaultPose, cue: VaultMotionCue, ms: number) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
    }
    const closing = cue === "close_900" && pose === "settled";
    const closed = pose === "settled";
    const lidT = closing ? ease(ms, 230, 650) : Number(closed);
    const glassT = closing ? ease(ms, 80, 420) : Number(closed);
    const gap = hero
      ? 1.81
      : cue === "run_accept"
        ? 1.81 - 0.39 * ease(ms, 0, 320)
        : 1.42;
    // Base fixed in world space, camera tracks the center as the lid seats.
    base.position.y = -gap;
    glass.position.y = (0.735 - gap) * glassT;
    lid.position.y = gap + (1.43 - 2 * gap) * lidT;
    guides.position.y = (base.position.y + lid.position.y) / 2;
    guides.scale.y = (lid.position.y - base.position.y) * 0.98;
    const inward = closing ? ease(ms, 0, 140) * (1 - ease(ms, 760, 900)) : 0;
    wire.opacity = closing ? 1 - ease(ms, 0, 140) : 1;
    guides.visible = lidT < 0.95;
    const center = (base.position.y + lid.position.y) / 2;
    const span = Math.max(hero ? 7.1 : 6.12 - 1.56 * lidT, (8.95 * h) / w);
    camera.left = (-span * w) / h / 2;
    camera.right = -camera.left;
    camera.top = span / 2 + center * 0.875;
    camera.bottom = camera.top - span;
    camera.updateProjectionMatrix();
    const pulse =
      cue === "fund_pulse"
        ? ms < 220
          ? ease(ms, 0, 220)
          : 1 - ease(ms, 220, 520)
        : 0;
    glass.material.uniforms.pulse.value = pulse;
    core.scale.setScalar(1 + pulse * 0.1);
    const reveal = cue === "intro" ? ms : Infinity;
    spin(
      cue === "proof_orbit" ? Math.min(1, ms / 420) : 0,
      center,
      inward,
      reveal,
    );
    ring(0, center, inward, reveal - 80);
    const sweep = closing ? (ms - 650) / 110 : cue === "intro" ? ms / 600 : 2;
    for (const part of [lid, glass, base])
      part.material.uniforms.sweep.value = -4 + 8 * sweep;
    renderer.render(scene, camera);
  }
  function dispose() {
    scene.traverse((obj) => {
      if (
        obj instanceof T.Mesh ||
        obj instanceof T.Sprite ||
        obj instanceof T.Line
      ) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
    });
    renderer.dispose();
  }
  return { draw, dispose };
}
