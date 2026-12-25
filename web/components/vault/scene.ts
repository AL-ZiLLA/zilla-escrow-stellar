import * as T from "three";
import { finish } from "./materials";
import { durations, sealMotion, type SceneCue, type VaultPose } from "./motion";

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
  const point = (t: number, target = new T.Vector3()) =>
    target.set(radius * Math.cos(t), tilt * Math.sin(t), radius * Math.sin(t));
  const track = new T.LineBasicMaterial({
    color: 0xafa2a0,
    transparent: true,
    opacity: 0.35,
  });
  group.add(
    new T.Line(
      new T.BufferGeometry().setFromPoints(
        Array.from({ length: 241 }, (_, i) => point((i * tau) / 240)),
      ),
      track,
    ),
  );
  const pins = phases.map((phase) => {
    const dot = new T.Mesh(
      new T.SphereGeometry(0.027, 12, 8),
      new T.MeshBasicMaterial({ color: 0xffeee2 }),
    );
    point(phase, dot.position);
    dot.add(glow(0.32, 1), glow(0.11, 1));
    group.add(dot);
    return dot;
  });
  // An additive, tapered trail follows the proof pin through the actual
  // 3D orbit, so the metal plates occlude it on the far side.
  const trail = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(48 * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(48 * 3), 3);
  for (let i = 0; i < 48; i++) {
    const fade = (1 - i / 48) ** 2;
    colors.setXYZ(i, fade, fade * 0.085, fade * 0.025);
  }
  trail.setAttribute("position", positions);
  trail.setAttribute("color", colors);
  const streak = new T.Line(
    trail,
    new T.LineBasicMaterial({
      transparent: true,
      vertexColors: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  streak.frustumCulled = false;
  group.add(streak);
  const v = new T.Vector3();
  scene.add(group);
  return (
    phase: number,
    center: number,
    inward: number,
    reveal: number,
    energy: number,
    lap = 0,
  ) => {
    group.scale.setScalar(1 - inward * 0.13);
    group.position.y = center;
    track.opacity = 0.35 + 0.35 * energy;
    pins.forEach((pin, i) => {
      point(phases[i] + phase + (i === 0 ? tau * lap : 0), pin.position);
      pin.scale.setScalar(
        ease(reveal, i * 80, i * 80 + 240) *
          (1 + energy * (i === 0 ? 1.35 : 0.5)),
      );
    });
    streak.visible = energy > 0.01;
    if (streak.visible) {
      for (let i = 0; i < 48; i++) {
        point(phases[0] + phase + tau * lap - Math.sign(skew) * i * 0.025, v);
        positions.setXYZ(i, v.x, v.y, v.z);
      }
      positions.needsUpdate = true;
      streak.material.opacity = energy;
    }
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
  const bloom = glow(4.1, 0.46);
  glass.add(core, coreEdge, bloom);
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
  const assembly = new T.Group();
  assembly.add(base, glass, lid, guides);
  scene.add(assembly);
  let width = 0,
    height = 0;
  function draw(
    pose: VaultPose,
    cue: SceneCue,
    ms: number,
    clock = 0,
    ambient = false,
  ) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
    }
    const closing = cue === "seal" && pose === "settled";
    const closed = pose === "settled";
    const close = closing ? sealMotion(ms) : null;
    const lidT = close?.lid ?? Number(closed);
    const glassT = close?.glass ?? Number(closed);
    const t = clock / 1000;
    const live = ambient && !closed;
    const beat = live ? Math.sin((t * tau) / (hero ? 7.5 : 4.2)) : 0;
    const progress = cue === "idle" ? 0 : Math.min(ms / durations[cue], 1);
    const envelope = Math.sin(progress * Math.PI) ** 2;
    const funding = cue === "fund_pulse" ? envelope : 0;
    const scanning = cue === "proof_orbit" || cue === "scope";
    const flare =
      close?.light ?? (cue === "fund_pulse" ? funding : envelope * 0.6);
    const gap = hero ? 1.81 : 1.42;
    const lift =
      (hero ? 0.072 : 0.1) * beat +
      funding * 0.18 +
      (cue === "run_accept" ? 0.23 * envelope : 0);
    const drift = live ? Math.sin((t * tau) / (hero ? 13 : 8)) : 0;
    assembly.rotation.y = drift * (hero ? 0.035 : 0.072);
    base.position.y = -gap;
    glass.position.y = (0.735 - gap) * glassT - beat * 0.052 + funding * 0.085;
    lid.position.y = gap + (1.43 - 2 * gap) * lidT + lift;
    guides.position.y = (base.position.y + lid.position.y) / 2;
    guides.scale.y = (lid.position.y - base.position.y) * 0.98;
    wire.opacity = close?.wire ?? 1;
    guides.visible = lidT < 0.95;
    const center = closed ? (base.position.y + lid.position.y) / 2 : 0;
    const span = Math.max(hero ? 7.1 : 6.12 - 1.56 * lidT, (8.95 * h) / w);
    camera.left = (-span * w) / h / 2;
    camera.right = -camera.left;
    camera.top = span / 2 + center * 0.875;
    camera.bottom = camera.top - span;
    camera.updateProjectionMatrix();

    const glowLevel = live ? (hero ? 0.12 : 0.2) * (1 + beat) : 0;
    const power = glowLevel + flare;
    glass.material.uniforms.pulse.value = power;
    core.scale.setScalar(1 + power * 0.12);
    bloom.material.opacity = 0.46 + power * 0.49;
    bloom.scale.setScalar(4.1 + power * 1.6);
    const reveal = cue === "intro" ? ms : Infinity;
    const inward = close?.pull ?? 0;
    const phase = live ? (t * tau) / (hero ? 32 : 13) : 0;
    const drive = scanning ? envelope : flare * 0.78;
    spin(phase, center, inward, reveal, drive, scanning ? progress : 0);
    ring(
      -phase * 0.77,
      center,
      inward,
      reveal - 80,
      drive,
      cue === "dispute" ? -progress : 0,
    );
    const sweep = close
      ? close.seam
      : cue === "idle"
        ? live
          ? (t / (hero ? 9 : 5)) % 1
          : 2
        : progress;
    for (const part of [lid, glass, base]) {
      part.material.uniforms.sweep.value = -4 + 8 * sweep;
      part.material.uniforms.lightShift.value = drift * 0.43;
    }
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
