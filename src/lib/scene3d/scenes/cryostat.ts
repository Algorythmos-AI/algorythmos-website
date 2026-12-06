/**
 * cryostat — the quantum computing guide.
 *
 * The familiar picture of a superconducting quantum computer with its covers off:
 * a "chandelier" of stacked cooling plates, each smaller and colder than the one
 * above, joined by rods, with coaxial lines spiralling down to a small chip at
 * the bottom. On the chip a 3×3 grid of qubits sits on its couplers; one
 * neighbouring pair at a time brightens together and fades, the way a two-qubit
 * gate acts on a pair. It turns slowly.
 *
 * The palette has no gold, so the plates are polished metal tinted by the brand
 * (scene rule 4: colours come from the theme).
 */
import {
  AdditiveBlending,
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  NormalBlending,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  BoxGeometry,
} from 'three';
import { disposeTree } from '../kit/dispose';
import { exit, frameSubject } from '../kit/frame';
import { createMotes } from '../kit/motes';
import { mixColor, toColor } from '../kit/palette';
import { createSoftPoints, setColorAt } from '../kit/points';
import type { Tier } from '../tier';
import type { Palette, SceneContext, SceneInput, SceneInstance, Viewport } from '../types';

export const stillAt = 3.0;

const BUDGET: Record<Tier, { lines: number; tubeSegments: number; radial: number; motes: number }> = {
  high: { lines: 10, tubeSegments: 140, radial: 6, motes: 220 },
  medium: { lines: 8, tubeSegments: 110, radial: 5, motes: 150 },
  low: { lines: 5, tubeSegments: 80, radial: 4, motes: 90 },
};

/** The stages, top (warmest) to bottom (coldest): height and radius of each plate. */
export const PLATES: readonly { y: number; r: number }[] = [
  { y: 1.95, r: 1.18 },
  { y: 1.2, r: 1.0 },
  { y: 0.5, r: 0.84 },
  { y: -0.15, r: 0.68 },
  { y: -0.75, r: 0.52 },
];
const PLATE_T = 0.07;
const CHIP_Y = -1.5;
const CHIP = 0.78;
const QUBIT_STEP = 0.22;

/**
 * Seconds one qubit pair takes to brighten and fade. Well over a third of a
 * second, so nothing flashes more than three times a second (WCAG 2.3.1).
 */
export const PAIR_PERIOD = 2.4;

/** Brightness of the active pair, 0…1, at a phase 0…1 of its period: zero at both ends, so pairs hand over smoothly. */
export function pairPulse(phase: number): number {
  const s = Math.sin(Math.PI * Math.min(1, Math.max(0, phase)));
  return s * s;
}

/** Neighbouring qubit pairs on a 3×3 grid (index = row * 3 + col): the couplers. */
export const COUPLERS: readonly [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const i = r * 3 + c;
      if (c < 2) out.push([i, i + 1]);
      if (r < 2) out.push([i, i + 3]);
    }
  }
  return out;
})();

export function create(ctx: SceneContext): SceneInstance {
  const { scene, camera, rng } = ctx;
  const budget = BUDGET[ctx.tier];
  let palette = ctx.palette;

  camera.position.set(0, 0, 9);
  camera.lookAt(0, 0, 0);
  const root = new Group();
  scene.add(root);
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(-3, 4, 4);
  const rim = new DirectionalLight(0xffffff, 0.9);
  rim.position.set(3, -1, -3);
  const fill = new AmbientLight(0xffffff, 0.35);
  root.add(key, rim, fill);

  /* The chandelier turns; the lights and motes stay put. */
  const rig = new Group();
  /* Centre the subject: it runs from above the top plate down to the chip. */
  rig.position.y = -0.2;
  root.add(rig);

  /* Plates, each with a thin edge ring that catches the theme's brand colour. */
  const plateMat = new MeshStandardMaterial({ metalness: 0.92, roughness: 0.26 });
  const edgeMat = new MeshStandardMaterial({ metalness: 0.5, roughness: 0.4 });
  for (const p of PLATES) {
    const plate = new Mesh(new CylinderGeometry(p.r, p.r, PLATE_T, 56), plateMat);
    plate.position.y = p.y;
    const edge = new Mesh(new TorusGeometry(p.r, 0.016, 6, 64), edgeMat);
    edge.rotation.x = Math.PI / 2;
    edge.position.y = p.y;
    rig.add(plate, edge);
  }

  /* Three rods between each pair of plates, and the central column of the stages. */
  const rodMat = new MeshStandardMaterial({ metalness: 0.85, roughness: 0.3 });
  const canMat = new MeshStandardMaterial({ metalness: 0.9, roughness: 0.22 });
  for (let i = 0; i < PLATES.length - 1; i++) {
    const a = PLATES[i];
    const b = PLATES[i + 1];
    const h = a.y - b.y - PLATE_T;
    const mid = (a.y + b.y) / 2;
    const rr = Math.min(a.r, b.r) * 0.86;
    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI * 2 + i * 0.5;
      const rod = new Mesh(new CylinderGeometry(0.028, 0.028, h, 8), rodMat);
      rod.position.set(Math.cos(ang) * rr, mid, Math.sin(ang) * rr);
      rig.add(rod);
    }
    const can = new Mesh(new CylinderGeometry(0.26 - i * 0.04, 0.26 - i * 0.04, h * 0.62, 24), canMat);
    can.position.y = mid;
    rig.add(can);
  }
  /* The cold finger that carries the chip below the last plate. */
  const last = PLATES[PLATES.length - 1];
  const fingerH = last.y - CHIP_Y - PLATE_T / 2 - 0.03;
  const finger = new Mesh(new CylinderGeometry(0.07, 0.09, fingerH, 16), canMat);
  finger.position.y = CHIP_Y + 0.03 + fingerH / 2;
  rig.add(finger);

  /* Coaxial lines: from the top plate down to the chip, half a turn of spiral, bowing out between plates. */
  const coaxMat = new MeshStandardMaterial({ metalness: 0.75, roughness: 0.32 });
  const top = PLATES[0];
  /* Plate radius at a height, interpolated between stages; the chip's half-width below the last. */
  const radiusAt = (y: number): number => {
    if (y >= top.y) return top.r;
    for (let i = 1; i < PLATES.length; i++) {
      const a = PLATES[i - 1];
      const b = PLATES[i];
      if (y >= b.y) return b.r + ((y - b.y) / (a.y - b.y)) * (a.r - b.r);
    }
    const t = Math.min(1, (last.y - y) / (last.y - CHIP_Y));
    return last.r + (CHIP * 0.5 - last.r) * t;
  };
  for (let n = 0; n < budget.lines; n++) {
    const a0 = (n / budget.lines) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const turn = 0.35 + rng() * 0.2;
    const inset = 0.62 + rng() * 0.12;
    const pts: Vector3[] = [];
    const steps = 32;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const y = top.y + (CHIP_Y + 0.05 - top.y) * t;
      /* Inside every plate it passes through, bowing outward a little between plates. */
      const gap = (t * (PLATES.length - 1 + 0.6)) % 1;
      const shell = radiusAt(y) * inset + 0.05 * Math.sin(Math.PI * gap);
      const ang = a0 + turn * Math.PI * t;
      pts.push(new Vector3(Math.cos(ang) * shell, y, Math.sin(ang) * shell));
    }
    const curve = new CatmullRomCurve3(pts);
    const tube = new Mesh(new TubeGeometry(curve, budget.tubeSegments, 0.013, budget.radial, false), coaxMat);
    rig.add(tube);
  }

  /* The chip, its couplers and its qubits. */
  const chipMat = new MeshStandardMaterial({ metalness: 0.45, roughness: 0.5 });
  const chip = new Mesh(new BoxGeometry(CHIP, 0.05, CHIP), chipMat);
  chip.position.y = CHIP_Y;
  rig.add(chip);
  const qy = CHIP_Y + 0.035;
  const qpos = (i: number) => [((i % 3) - 1) * QUBIT_STEP, qy, (Math.floor(i / 3) - 1) * QUBIT_STEP] as const;
  const couplerPos: number[] = [];
  for (const [a, b] of COUPLERS) couplerPos.push(...qpos(a), ...qpos(b));
  const couplerGeo = new BufferGeometry();
  couplerGeo.setAttribute('position', new BufferAttribute(new Float32Array(couplerPos), 3));
  const couplerMat = new LineBasicMaterial({ transparent: true, depthWrite: false });
  rig.add(new LineSegments(couplerGeo, couplerMat));
  /* The coupler of the active pair, drawn again on top. */
  const activeGeo = new BufferGeometry();
  const activePos = new BufferAttribute(new Float32Array(6), 3);
  activeGeo.setAttribute('position', activePos);
  const activeMat = new LineBasicMaterial({ transparent: true, depthWrite: false });
  const active = new LineSegments(activeGeo, activeMat);
  active.frustumCulled = false;
  rig.add(active);
  const qubits = createSoftPoints(9, 0.3, 1);
  for (let i = 0; i < 9; i++) qubits.position.setXYZ(i, ...qpos(i));
  qubits.position.needsUpdate = true;
  rig.add(qubits.points);
  /* Which pair acts in each period: seeded, never the same pair twice running. */
  const order: number[] = [];
  for (let i = 0; i < 24; i++) {
    let pick = Math.floor(rng() * COUPLERS.length);
    if (i > 0 && pick === order[i - 1]) pick = (pick + 1) % COUPLERS.length;
    order.push(pick);
  }

  const motes = createMotes(budget.motes, rng, { x: 4.2, y: 3, near: -0.8, far: -4.8 });
  root.add(motes.points);

  const tmp = new Color();
  const idle = new Color();
  const lit = new Color();
  const applyTheme = () => {
    const { brand, accent, text, bg, light } = palette;
    /* Polished metal: near-white on dark, near-ink on light, tinted toward the brand. */
    mixColor(text, brand, light ? 0.45 : 0.22, plateMat.color);
    mixColor(text, brand, light ? 0.5 : 0.3, canMat.color);
    mixColor(text, brand, light ? 0.55 : 0.35, rodMat.color);
    mixColor(text, accent, light ? 0.5 : 0.3, coaxMat.color);
    mixColor(bg, brand, light ? 0.35 : 0.25, chipMat.color);
    toColor(brand, edgeMat.color);
    toColor(brand, edgeMat.emissive);
    edgeMat.emissiveIntensity = light ? 0.15 : 0.6;
    toColor(brand, plateMat.emissive);
    plateMat.emissiveIntensity = light ? 0.02 : 0.06;
    toColor(accent, chipMat.emissive);
    chipMat.emissiveIntensity = light ? 0.03 : 0.12;
    mixColor(brand, accent, 0.4, couplerMat.color);
    couplerMat.opacity = light ? 0.55 : 0.45;
    toColor(accent, activeMat.color);
    for (const mat of [couplerMat, activeMat]) {
      mat.blending = light ? NormalBlending : AdditiveBlending;
      mat.needsUpdate = true;
    }
    mixColor(brand, bg, light ? 0.35 : 0.35, idle);
    toColor(accent, lit);
    qubits.setLight(light, light ? 0.95 : 1);
    motes.setTheme(palette);
    key.intensity = light ? 2.6 : 2.2;
    scene.environmentIntensity = light ? 1.15 : 0.85;
  };
  applyTheme();

  return {
    update(_dt: number, time: number, input: SceneInput) {
      const u = exit(input);
      root.rotation.set(0.3 + input.pointerY * 0.06, input.pointerX * 0.12, 0);
      root.position.y = 0.05 - u * 0.5;
      rig.rotation.y = time * 0.14;

      const cycle = time / PAIR_PERIOD;
      const pair = COUPLERS[order[Math.floor(cycle) % order.length]];
      const glow = pairPulse(cycle - Math.floor(cycle));
      for (let i = 0; i < 9; i++) {
        const on = i === pair[0] || i === pair[1] ? glow : 0;
        setColorAt(qubits.color, i, tmp.copy(idle).lerp(lit, 0.25 + 0.75 * on));
        qubits.scale.setX(i, 0.8 + 0.5 * on);
      }
      qubits.color.needsUpdate = true;
      qubits.scale.needsUpdate = true;
      const [ax, ay, az] = qpos(pair[0]);
      const [bx, by, bz] = qpos(pair[1]);
      activePos.setXYZ(0, ax, ay + 0.002, az);
      activePos.setXYZ(1, bx, by + 0.002, bz);
      activePos.needsUpdate = true;
      activeMat.opacity = glow * (palette.light ? 0.95 : 0.9);
    },
    setTheme(next: Palette) {
      palette = next;
      applyTheme();
    },
    resize(view: Viewport) {
      frameSubject(camera, view, 2.25);
      qubits.setPointScale(view.pointScale);
      motes.setPointScale(view.pointScale);
    },
    dispose() {
      scene.remove(root);
      disposeTree(root);
    },
  };
}
