// Las monturas: cada una arma su cuerpo y devuelve las partes que se animan.
// Todas comparten el jinete, las riendas y el galope (horse3d.js). El cuello
// parte de NECK y "head" es el punto de la cabeza donde se ponen los disfraces.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import {
  SPHERE, SPHERE_X, std, mesh, piece, blob, capsule, group, cone, box, cylinder, torus,
  BLACK, TACK, HOOF, IVORY, PINK, GOLD,
} from "./primitives.js";

const TAU = Math.PI * 2;
const EAR = cone(0.035, 0.14, 8), MANE = box(0.1, 0.13, 0.05), TAIL_HAIR = cone(0.12, 0.7, 10);
const HOOF_GEO = cylinder(0.05, 0.065, 0.075), FOOT = box(0.24, 0.07, 0.16), TOE = cone(0.035, 0.12, 6);
const HORN = cone(0.045, 0.42, 10), STUB = cone(0.04, 0.2, 8), TOOTH = cone(0.022, 0.07, 5), SPIKE = cone(0.07, 0.2, 4);
const CURL = torus(0.09, 0.022, TAU * 0.85), RING = torus(0.06, 0.012);
const RAINBOW = ["#ff4d6d", "#ff9f1c", "#ffe14a", "#4ade80", "#38bdf8", "#a78bfa"];
const NECK = [0.72, 1.5];

/** Pata articulada. spec: { l1, l2, r, upper, lower, foot, footM, muscle } */
function leg(parent, hip, front, spec) {
  const { l1 = 0.6, l2 = 0.66, r = 0.075, upper, lower, foot = "hoof", footM = HOOF, muscle = 1, stance = 0.08, off } = spec;
  const g = group(parent, hip);
  const bulk = front ? [0.15, 0.3, 0.12] : [0.19, 0.34, 0.14];
  blob(g, [front ? 0.02 : -0.02, front ? -0.12 : -0.14, 0], bulk.map((v) => v * muscle), upper);
  capsule(g, [0, 0, 0], [0, -l1, 0], front ? r : r + 0.005, upper);
  const knee = group(g, [0, -l1, 0]);
  blob(knee, [0, 0, 0], [r, r * 1.07, r * 0.9], lower);
  capsule(knee, [0, 0, 0], [0, -l2 + 0.09, 0], r * 0.56, lower);
  blob(knee, [0, -l2 + 0.09, 0], [r * 0.77, r * 0.8, r * 0.74], lower);
  capsule(knee, [0, -l2 + 0.09, 0], [0.03, -l2 + 0.05, 0], r * 0.6, lower);
  if (foot === "hoof") piece(knee, HOOF_GEO, footM, [0.035, -l2 + 0.025, 0]);
  else {
    piece(knee, FOOT, footM, [0.09, -l2 + 0.035, 0]);
    for (const z of [-0.055, 0, 0.055]) piece(knee, TOE, foot === "claw" ? IVORY : footM, [0.25, -l2 + 0.035, z], -Math.PI / 2);
  }
  return { g, knee, front, off, l1, l2, stance: front ? 0 : stance };
}

// cuatro patas con los desfases del galope; +z es el lado de la cámara
function fourLegs(inner, spec, { fx = 0.62, rx = -0.58, hy = 1.2, ry = 1.25, hz = 0.17 } = {}) {
  return [
    leg(inner, [fx, hy, hz], true, { ...spec, off: 0.46 }),
    leg(inner, [fx - 0.02, hy, -hz], true, { ...spec, off: 0.36 }),
    leg(inner, [rx, ry, hz + 0.01], false, { ...spec, off: 0.12 }),
    leg(inner, [rx - 0.02, ry, -hz - 0.01], false, { ...spec, off: 0.02 }),
  ];
}

function eyes(parent, at, spread, size = 0.03, mat = BLACK) {
  for (const z of [spread, -spread]) blob(parent, [at[0], at[1], z], [size, size, size * 0.7], mat);
}

function tailGroups(inner, at, joint = [-0.18, -0.08]) {
  const tail = group(inner, [at[0], at[1], 0]);
  const tail2 = group(tail, [joint[0], joint[1], 0]);
  return { tail, tail2 };
}

function mouthPiece(neck, at) {
  const bit = new THREE.Object3D();
  bit.position.set(at[0], at[1], 0);
  neck.add(bit);
  return bit;
}

const nl = (x, y, z = 0) => [x - NECK[0], y - NECK[1], z];

// Cuerpo equino: sirve para caballo, unicornio, cebra y vaca.
function equine(inner, { coat, mane, lower = coat, pattern, manes, blinkers }) {
  const geo = pattern ? SPHERE_X : SPHERE;
  blob(inner, [-0.02, 1.34, 0], [0.92, 0.36, 0.32], coat, geo);
  blob(inner, [0.56, 1.3, 0], [0.42, 0.4, 0.3], coat, geo);
  blob(inner, [-0.62, 1.37, 0], [0.47, 0.41, 0.34], coat, geo);
  blob(inner, [-0.05, 1.14, 0], [0.62, 0.2, 0.26], coat, geo);
  blob(inner, [0.04, 1.69, 0], [0.25, 0.05, 0.19], TACK);

  const neck = group(inner, [NECK[0], NECK[1], 0]);
  capsule(neck, nl(0.6, 1.42), nl(1.12, 1.95), 0.21, coat, 0.82);
  capsule(neck, nl(0.92, 1.78), nl(1.26, 2.04), 0.14, coat, 0.9);
  capsule(neck, nl(1.27, 2.03), nl(1.78, 1.69), 0.115, coat);
  blob(neck, nl(1.34, 1.92), [0.16, 0.15, 0.11], coat);
  blob(neck, nl(1.79, 1.68), [0.1, 0.09, 0.085], coat);
  for (const z of [0.06, -0.06]) piece(neck, EAR, coat, nl(1.2, 2.17, z), 0.35);
  for (const z of [0.105, -0.105]) {
    blob(neck, nl(1.43, 1.97, z), [0.03, 0.03, 0.02], BLACK);
    if (blinkers) blob(neck, nl(1.42, 1.98, z * 1.08), [0.055, 0.045, 0.02], blinkers);
    blob(neck, nl(1.86, 1.67, z * 0.5), [0.022, 0.018, 0.02], BLACK);
    capsule(neck, nl(1.3, 2.06, z * 1.05), nl(1.6, 1.66, z * 0.9), 0.012, TACK);
  }
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    piece(neck, MANE, manes?.[i % manes.length] ?? mane, nl(0.62 + t * 0.58, 1.66 + t * 0.42), -0.8 + Math.sin(i * 2.1) * 0.15);
  }
  const head = group(neck, nl(1.34, 1.92));
  const bit = mouthPiece(neck, nl(1.66, 1.64));

  const { tail, tail2 } = tailGroups(inner, [-1.02, 1.5]);
  capsule(tail, [0, 0, 0], [-0.18, -0.08, 0], 0.06, mane);
  if (manes) {
    manes.forEach((m, i) => capsule(tail2, [0, 0, (i - 2.5) * 0.025], [-0.12 - (i % 3) * 0.06, -0.5 - (i % 2) * 0.14, (i - 2.5) * 0.05], 0.035, m));
  } else piece(tail2, TAIL_HAIR, mane, [-0.05, -0.32], -0.15);

  const legs = fourLegs(inner, { upper: coat, lower });
  return { neck, head, bit, tail, tail2, legs, horseBody: true, seat: [0.04, 1.69], cloth: { at: [0.02, 1.34, 0], size: [0.935, 0.372, 0.334] } };
}

// textura de pelaje dibujada por código
function hide(draw) {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  draw(c.getContext("2d"), 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const patched = (base, ink, seed) => hide((g, w) => {
  g.fillStyle = base; g.fillRect(0, 0, w, w);
  g.fillStyle = ink;
  let a = seed * 997 + 13;
  const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 13; i++) {
    const x = r() * w, y = 30 + r() * (w - 60), s = 12 + r() * 26;
    for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(x + (r() - 0.5) * s, y + (r() - 0.5) * s, s * (0.4 + r() * 0.5), s * (0.3 + r() * 0.5), r() * 3, 0, TAU); g.fill(); }
  }
});

function horse(inner, h) {
  const coat = std(h.coat.body, 0.42, { metalness: 0.05 });
  return equine(inner, { coat, mane: std(h.coat.mane, 0.85), lower: std(h.coat.leg, 0.5), blinkers: std(h.silks.cap, 0.5) });
}

function unicorn(inner) {
  const coat = std("#fbf6ff", 0.35, { emissive: "#3a2a4a", emissiveIntensity: 0.35 });
  const manes = RAINBOW.map((c) => std(c, 0.5, { emissive: c, emissiveIntensity: 0.35 }));
  const parts = equine(inner, { coat, mane: manes[5], manes });
  piece(parts.head, HORN, GOLD, [0.12, 0.3], -0.55);
  for (let i = 0; i < 4; i++) piece(parts.head, RING, GOLD, [0.04 + i * 0.043, 0.18 + i * 0.07], -0.55, Math.PI / 2).scale.setScalar(0.85 - i * 0.16);
  return { ...parts, trail: RAINBOW };
}

function zebra(inner) {
  const stripes = hide((g, w) => {
    g.fillStyle = "#f4f1e8"; g.fillRect(0, 0, w, w);
    g.fillStyle = "#15120f";
    for (let y = 6; y < w; y += 34) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.07 + y) * 6); for (let x = w; x >= 0; x -= 32) g.lineTo(x, y + 15 + Math.sin(x * 0.09 + y) * 6); g.fill(); }
  });
  const coat = std("#ffffff", 0.5, { map: stripes });
  return { ...equine(inner, { coat, mane: std("#1a1612", 0.9), pattern: true }), textures: [stripes] };
}

function cow(inner, h) {
  const spots = patched("#f6f3ea", h.num % 3 === 0 ? "#6b3a1f" : "#191613", h.num);
  const coat = std("#ffffff", 0.6, { map: spots });
  const parts = equine(inner, { coat, mane: std("#2a2420", 0.9), pattern: true });
  blob(parts.head, [0.42, -0.25, 0], [0.14, 0.12, 0.13], PINK);
  for (const s of [1, -1]) {
    piece(parts.head, STUB, IVORY, [-0.12, 0.2, s * 0.13], 0.2, s * 0.8);
    blob(parts.head, [-0.16, 0.08, s * 0.19], [0.05, 0.035, 0.11], coat);
    blob(parts.head, [0.52, -0.25, s * 0.05], [0.02, 0.025, 0.02], BLACK);
  }
  blob(inner, [-0.42, 0.93, 0], [0.22, 0.15, 0.2], PINK);
  for (const [x, z] of [[-0.5, 0.09], [-0.34, 0.09], [-0.5, -0.09], [-0.34, -0.09]]) capsule(inner, [x, 0.84, z], [x, 0.76, z], 0.028, PINK);
  piece(parts.neck, torus(0.19, 0.025), std("#b0182a", 0.6), [0.27, 0.27], 0.75, Math.PI / 2);
  blob(parts.neck, [0.4, 0.1, 0], [0.08, 0.1, 0.08], GOLD);
  return { ...parts, textures: [spots] };
}

function pig(inner) {
  const skin = std("#f4a6b0", 0.55), dark = std("#d67b88", 0.6);
  blob(inner, [-0.05, 1.08, 0], [0.92, 0.55, 0.48], skin);
  blob(inner, [0.3, 1.05, 0], [0.6, 0.52, 0.44], skin);
  blob(inner, [0.04, 1.63, 0], [0.25, 0.05, 0.2], TACK);
  const neck = group(inner, [NECK[0], 1.25, 0]);
  blob(neck, [0.42, 0.12, 0], [0.36, 0.33, 0.31], skin);
  const snout = piece(neck, cylinder(0.14, 0.17, 0.2, 20), dark, [0.8, 0.05], -Math.PI / 2);
  snout.castShadow = true;
  for (const s of [1, -1]) {
    blob(neck, [0.91, 0.06, s * 0.055], [0.015, 0.045, 0.028], BLACK);
    piece(neck, cone(0.11, 0.24, 4), dark, [0.36, 0.43, s * 0.2], -0.5, s * 0.45);
  }
  eyes(neck, [0.66, 0.26], 0.19, 0.038);
  const head = group(neck, [0.42, 0.14]);
  const bit = mouthPiece(neck, [0.7, -0.08]);
  const { tail, tail2 } = tailGroups(inner, [-0.93, 1.2], [-0.08, 0.02]);
  capsule(tail, [0, 0, 0], [-0.08, 0.02, 0], 0.035, skin);
  piece(tail2, CURL, dark, [-0.08, 0.03], 0);
  const legs = fourLegs(inner, { upper: skin, lower: skin, footM: dark, l1: 0.36, l2: 0.42, r: 0.11, muscle: 1 }, { hy: 0.8, ry: 0.82, hz: 0.27, fx: 0.55, rx: -0.55 });
  return { neck, head, bit, tail, tail2, legs, seat: [0.04, 1.66], cloth: { at: [-0.02, 1.1, 0], size: [0.94, 0.57, 0.5] } };
}

function llama(inner, h) {
  const wool = std(["#efe2c6", "#c99f6b", "#7d5a3c", "#f7f2e8"][h.num % 4], 1), face = std("#d8c3a0", 0.9), dark = std("#5a4330", 0.9);
  blob(inner, [-0.05, 1.33, 0], [0.82, 0.42, 0.36], wool);
  // lana: bollos repartidos por el lomo y la grupa
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996, u = (i / 45) * 2 - 1, ring = Math.sqrt(1 - u * u * 0.8);
    blob(inner, [-0.05 + u * 0.76, 1.33 + Math.sin(a) * 0.36 * ring, Math.cos(a) * 0.31 * ring], [0.13, 0.13, 0.12], wool);
  }
  blob(inner, [0.04, 1.73, 0], [0.25, 0.05, 0.19], TACK);
  const neck = group(inner, [NECK[0] - 0.08, 1.45, 0]);
  capsule(neck, [0, 0, 0], [0.34, 0.92, 0], 0.15, wool);
  for (let i = 0; i < 6; i++) blob(neck, [0.05 + i * 0.056, 0.12 + i * 0.15, 0], [0.18, 0.13, 0.17], wool);
  blob(neck, [0.4, 1.04, 0], [0.17, 0.15, 0.13], wool);
  capsule(neck, [0.45, 1.0, 0], [0.68, 0.94, 0], 0.085, face);
  eyes(neck, [0.53, 1.09], 0.11);
  for (const s of [1, -1]) {
    piece(neck, cone(0.045, 0.26, 8), wool, [0.33, 1.27, s * 0.09], 0.15, s * 0.2);
    blob(neck, [0.76, 0.95, s * 0.035], [0.018, 0.018, 0.018], BLACK);
  }
  blob(neck, [0.74, 0.9, 0], [0.05, 0.02, 0.05], dark);
  // collar de borlas
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    blob(neck, [0.13 + Math.cos(a) * 0.18, 0.34 - Math.cos(a) * 0.06, Math.sin(a) * 0.18], [0.045, 0.05, 0.045], std(RAINBOW[i % 6], 0.8));
  }
  const head = group(neck, [0.42, 1.04]);
  const bit = mouthPiece(neck, [0.66, 0.9]);
  const { tail, tail2 } = tailGroups(inner, [-0.85, 1.48], [-0.1, 0]);
  blob(tail, [-0.06, 0, 0], [0.13, 0.12, 0.11], wool);
  blob(tail2, [-0.04, -0.06, 0], [0.11, 0.14, 0.09], wool);
  const legs = fourLegs(inner, { upper: wool, lower: face, footM: dark, muscle: 0.9, r: 0.07 });
  return { neck, head, bit, tail, tail2, legs, neckDrop: 0.6, seat: [0.04, 1.73], cloth: { at: [-0.05, 1.33, 0], size: [0.86, 0.5, 0.47] } };
}

function ostrich(inner, h) {
  const plumes = std("#1d1a1d", 0.95), white = std("#f5f1ea", 0.9), skin = std("#d99c8a", 0.75), beak = std("#e8a13a", 0.5);
  blob(inner, [-0.1, 1.42, 0], [0.62, 0.46, 0.4], plumes);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996, u = (i / 25) * 2 - 1, ring = Math.sqrt(1 - u * u * 0.8);
    blob(inner, [-0.1 + u * 0.55, 1.42 + Math.sin(a) * 0.36 * ring, Math.cos(a) * 0.32 * ring], [0.17, 0.14, 0.14], plumes);
  }
  blob(inner, [0.02, 1.86, 0], [0.23, 0.05, 0.18], TACK);
  const wings = [1, -1].map((s) => {
    const w = group(inner, [0.1, 1.56, s * 0.36]);
    blob(w, [-0.3, -0.06, s * 0.04], [0.42, 0.2, 0.07], plumes);
    blob(w, [-0.66, -0.1, s * 0.05], [0.22, 0.13, 0.05], white);
    return w;
  });
  const neck = group(inner, [0.42, 1.5, 0]);
  capsule(neck, [0, 0, 0], [0.34, 0.2, 0], 0.11, plumes);
  capsule(neck, [0.3, 0.17, 0], [0.62, 1.05, 0], 0.055, skin);
  blob(neck, [0.68, 1.13, 0], [0.14, 0.11, 0.1], skin);
  for (const z of [0.075, -0.075]) { blob(neck, [0.73, 1.17, z], [0.042, 0.048, 0.025], white); blob(neck, [0.75, 1.17, z * 1.25], [0.022, 0.026, 0.012], BLACK); }
  piece(neck, cone(0.06, 0.24, 8), beak, [0.9, 1.1], -Math.PI / 2 - 0.12);
  for (let i = 0; i < 5; i++) capsule(neck, [0.66, 1.22, (i - 2) * 0.025], [0.55 - (i % 2) * 0.05, 1.38, (i - 2) * 0.05], 0.008, plumes);
  const head = group(neck, [0.68, 1.13]);
  const bit = mouthPiece(neck, [0.84, 1.07]);
  const { tail, tail2 } = tailGroups(inner, [-0.68, 1.55], [-0.14, 0.04]);
  blob(tail, [-0.08, 0.02, 0], [0.2, 0.17, 0.2], white);
  for (let i = 0; i < 7; i++) capsule(tail2, [0, 0, (i - 3) * 0.04], [-0.28 - (i % 2) * 0.1, 0.1 - (i % 3) * 0.14, (i - 3) * 0.09], 0.045, white);
  const spec = { upper: skin, lower: skin, foot: "bird", footM: skin, muscle: 0.75, l1: 0.66, l2: 0.68, r: 0.065, stance: 0.14 };
  const legs = [
    leg(inner, [0.02, 1.34, 0.16], false, { ...spec, off: 0.1 }),
    leg(inner, [-0.04, 1.34, -0.16], false, { ...spec, off: 0.6 }),
  ];
  const animate = (s) => wings.forEach((w, i) => (w.rotation.x = (i ? 1 : -1) * s.run * (0.25 + 0.3 * Math.abs(Math.sin(TAU * s.phase)))));
  return { neck, head, bit, tail, tail2, legs, animate, neckDrop: 1.3, seat: [0.02, 1.86], cloth: { at: [-0.08, 1.42, 0], size: [0.66, 0.54, 0.5] } };
}

function trex(inner, h) {
  const tone = ["#4f8a3c", "#8a6a2f", "#3c7a74", "#7a4a7d"][h.num % 4];
  const skin = std(tone, 0.8), belly = std("#e3d59a", 0.85), ridge = std("#d95f2b", 0.7);
  blob(inner, [-0.08, 1.38, 0], [0.72, 0.48, 0.38], skin);
  blob(inner, [0.02, 1.22, 0], [0.6, 0.36, 0.34], belly);
  blob(inner, [0.02, 1.84, 0], [0.24, 0.05, 0.19], TACK);
  const neck = group(inner, [0.48, 1.55, 0]);
  capsule(neck, [0, 0, 0], [0.4, 0.42, 0], 0.21, skin);
  blob(neck, [0.55, 0.53, 0], [0.34, 0.25, 0.22], skin);
  capsule(neck, [0.62, 0.55, 0], [1.02, 0.5, 0], 0.14, skin);
  const jaw = group(neck, [0.5, 0.38, 0]);
  capsule(jaw, [0, 0, 0], [0.48, -0.03, 0], 0.075, belly);
  for (let i = 0; i < 6; i++) {
    for (const z of [0.11, -0.11]) {
      piece(neck, TOOTH, IVORY, [0.68 + i * 0.07, 0.38, z * (1 - i * 0.07)], Math.PI);
      if (i < 5) piece(jaw, TOOTH, IVORY, [0.2 + i * 0.065, 0.085, z * 0.62]);
    }
  }
  for (const z of [0.17, -0.17]) { blob(neck, [0.68, 0.66, z], [0.065, 0.065, 0.04], std("#ffd21f", 0.3, { emissive: "#805800" })); blob(neck, [0.71, 0.66, z * 1.2], [0.018, 0.045, 0.012], BLACK); }
  for (let i = 0; i < 4; i++) piece(neck, SPIKE, ridge, [0.05 + i * 0.14, 0.28 + i * 0.14], 0.5);
  const head = group(neck, [0.58, 0.55]);
  const bit = mouthPiece(neck, [0.9, 0.42]);
  for (const s of [1, -1]) {
    capsule(inner, [0.52, 1.33, s * 0.3], [0.7, 1.18, s * 0.33], 0.055, skin);
    capsule(inner, [0.7, 1.18, s * 0.33], [0.88, 1.24, s * 0.31], 0.038, skin);
  }
  const { tail, tail2 } = tailGroups(inner, [-0.66, 1.42], [-0.55, -0.02]);
  capsule(tail, [0.1, 0, 0], [-0.55, -0.02, 0], 0.22, skin);
  capsule(tail2, [0, 0, 0], [-0.45, 0.03, 0], 0.13, skin);
  capsule(tail2, [-0.45, 0.03, 0], [-0.85, 0.14, 0], 0.06, skin);
  for (let i = 0; i < 4; i++) { piece(tail, SPIKE, ridge, [-0.05 - i * 0.14, 0.24], 0.3); piece(tail2, SPIKE, ridge, [-0.05 - i * 0.17, 0.16 - i * 0.02], 0.3).scale.setScalar(0.75 - i * 0.1); }
  const spec = { upper: skin, lower: skin, foot: "claw", footM: skin, muscle: 1.35, l1: 0.6, l2: 0.64, r: 0.12, stance: 0.16 };
  const legs = [
    leg(inner, [-0.12, 1.25, 0.3], false, { ...spec, off: 0.1 }),
    leg(inner, [-0.16, 1.25, -0.3], false, { ...spec, off: 0.6 }),
  ];
  const animate = (s) => (jaw.rotation.z = -0.12 - (s.drive || s.celebrate || 0) * 0.3 * (1 + Math.sin(TAU * s.phase)));
  return { neck, head, bit, tail, tail2, legs, animate, neckDrop: 0.7, seat: [0.02, 1.84], cloth: { at: [-0.08, 1.38, 0], size: [0.76, 0.51, 0.41] } };
}

function dragon(inner, h) {
  const tone = ["#b4202c", "#1f8a5b", "#3a47b8", "#7a2a9c", "#c96a12"][h.num % 5];
  const scales = std(tone, 0.35, { metalness: 0.35 }), belly = std("#f0c96a", 0.55, { metalness: 0.2 }), membrane = std(tone, 0.6, { side: THREE.DoubleSide, emissive: tone, emissiveIntensity: 0.25 });
  blob(inner, [-0.04, 1.34, 0], [0.9, 0.36, 0.3], scales);
  blob(inner, [0.02, 1.17, 0], [0.75, 0.22, 0.25], belly);
  blob(inner, [0.04, 1.69, 0], [0.25, 0.05, 0.19], TACK);
  const neck = group(inner, [0.66, 1.42, 0]);
  capsule(neck, [0, 0, 0], [0.35, 0.5, 0], 0.16, scales);
  capsule(neck, [0.35, 0.5, 0], [0.62, 0.66, 0], 0.12, scales);
  blob(neck, [0.7, 0.68, 0], [0.19, 0.14, 0.14], scales);
  capsule(neck, [0.75, 0.68, 0], [1.08, 0.57, 0], 0.085, scales);
  for (const s of [1, -1]) {
    piece(neck, cone(0.045, 0.36, 8), IVORY, [0.52, 0.88, s * 0.09], 0.9);
    blob(neck, [0.8, 0.75, s * 0.11], [0.038, 0.032, 0.022], std("#ffe14a", 0.3, { emissive: "#b08000" }));
    blob(neck, [1.13, 0.6, s * 0.035], [0.018, 0.018, 0.018], BLACK);
  }
  for (let i = 0; i < 5; i++) piece(neck, SPIKE, belly, [0.02 + i * 0.11, 0.2 + i * 0.13], 0.55).scale.setScalar(0.8);
  // aliento de fuego en la recta final
  const fire = group(neck, [1.14, 0.55, 0]);
  const flames = [["#ff5a1f", 0.26, 1.5, 0.55], ["#ffae1f", 0.18, 1.1, 0.75], ["#fff3a0", 0.09, 0.7, 0.95]].map(([color, r, len, opacity]) => {
    const m = new THREE.Mesh(cone(r, len, 12), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.z = Math.PI / 2; m.position.set(len / 2, -0.04, 0);
    fire.add(m);
    return { m, len };
  });
  fire.visible = false;
  const head = group(neck, [0.7, 0.68]);
  const bit = mouthPiece(neck, [1.0, 0.56]);
  // alas membranosas
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.25, 0);
  [[0.05, 0.95], [-0.45, 1.45], [-0.5, 0.95], [-0.85, 1.1], [-0.82, 0.65], [-1.2, 0.6], [-0.75, 0.05]].forEach(([x, y]) => wingShape.lineTo(x, y));
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  wingGeo.userData.shared = true;
  const wings = [1, -1].map((s) => {
    const w = group(inner, [0.3, 1.55, s * 0.2]);
    mesh(w, wingGeo, membrane);
    capsule(w, [0.25, 0, 0], [0.05, 0.95, 0], 0.04, scales);
    capsule(w, [0.05, 0.95, 0], [-0.45, 1.45, 0], 0.022, scales);
    return w;
  });
  const { tail, tail2 } = tailGroups(inner, [-0.85, 1.38], [-0.45, -0.05]);
  capsule(tail, [0, 0, 0], [-0.45, -0.05, 0], 0.13, scales);
  capsule(tail2, [0, 0, 0], [-0.55, -0.02, 0], 0.06, scales);
  piece(tail2, cone(0.14, 0.3, 4), belly, [-0.68, -0.02], Math.PI / 2);
  for (let i = 0; i < 4; i++) piece(tail, SPIKE, belly, [-0.02 - i * 0.12, 0.14 - i * 0.015], 0.4).scale.setScalar(0.65);
  const legs = fourLegs(inner, { upper: scales, lower: scales, foot: "claw", footM: scales, r: 0.09 });
  const animate = (s) => {
    const time = s.time ?? 0;
    const flap = Math.sin(TAU * s.phase) * s.run + Math.sin(time * 2) * (1 - s.run) * 0.4;
    wings.forEach((w, i) => (w.rotation.x = (i ? -1 : 1) * (0.65 + 0.55 * flap)));
    fire.visible = (s.drive || 0) > 0.6 && Math.sin(time * 1.7 + h.num * 2.1) > 0.35;
    if (fire.visible) flames.forEach(({ m, len }, i) => { const k = 0.8 + 0.3 * Math.sin(time * 31 + i * 2); m.scale.set(1, k, 1); m.position.x = (len * k) / 2; });
  };
  return { neck, head, bit, tail, tail2, legs, animate, seat: [0.04, 1.69], cloth: { at: [-0.02, 1.34, 0], size: [0.92, 0.38, 0.315] } };
}

export const MOUNTS = {
  horse: { label: "Caballo", icon: "🐎", build: horse },
  unicorn: { label: "Unicornio", icon: "🦄", build: unicorn },
  zebra: { label: "Cebra", icon: "🦓", build: zebra },
  cow: { label: "Vaca", icon: "🐄", build: cow },
  pig: { label: "Chancho", icon: "🐖", build: pig },
  llama: { label: "Llama", icon: "🦙", build: llama },
  ostrich: { label: "Avestruz", icon: "🪶", build: ostrich },
  trex: { label: "T-Rex", icon: "🦖", build: trex },
  dragon: { label: "Dragón", icon: "🐉", build: dragon },
};
