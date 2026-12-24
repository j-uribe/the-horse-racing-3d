// Disfraces de cada mundo para caballos y jinetes (se agregan sobre buildHorse).
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const TAU = Math.PI * 2;
// Geometrías y materiales compartidos: disposeHorse no los libera.
const shared = (o) => { o.userData.shared = true; return o; };
const geo = shared;
const mat = (color, roughness = 0.7, extra = {}) => shared(new THREE.MeshStandardMaterial({ color, roughness, ...extra }));

const G = {
  cone: geo(new THREE.ConeGeometry(0.11, 0.3, 14)),
  brim: geo(new THREE.TorusGeometry(0.105, 0.028, 8, 20)),
  pom: geo(new THREE.SphereGeometry(0.045, 10, 8)),
  antler: geo(new THREE.CylinderGeometry(0.014, 0.022, 0.36, 6)),
  tine: geo(new THREE.CylinderGeometry(0.009, 0.014, 0.16, 5)),
  nose: geo(new THREE.SphereGeometry(0.075, 12, 8)),
  collar: geo(new THREE.TorusGeometry(0.23, 0.03, 8, 24)),
  bell: geo(new THREE.SphereGeometry(0.05, 10, 8)),
  wide: geo(new THREE.CylinderGeometry(0.22, 0.22, 0.018, 24)),
  crown: geo(new THREE.CylinderGeometry(0.075, 0.1, 0.13, 16)),
  scarf: geo(new THREE.TorusGeometry(0.085, 0.03, 8, 16)),
  bowl: geo(new THREE.SphereGeometry(0.19, 24, 16)),
  tank: geo(new THREE.CapsuleGeometry(0.07, 0.24, 4, 10)),
  pipe: geo(new THREE.TorusGeometry(0.11, 0.014, 6, 16, Math.PI)),
  visor: geo(new THREE.BoxGeometry(0.04, 0.05, 0.2)),
  stripe: geo(new THREE.TorusGeometry(0.335, 0.016, 6, 40)),
  band: geo(new THREE.TorusGeometry(0.075, 0.014, 6, 20)),
};
const M = {
  red: mat("#c8202a"), white: mat("#f7f7f4", 0.9), antler: mat("#8a6236"), gold: mat("#e8b923", 0.3, { metalness: 0.7 }),
  rudolph: mat("#ff2a2a", 0.4, { emissive: "#ff1010", emissiveIntensity: 1.4 }), green: mat("#1c7f37"),
  leather: mat("#8a5a2b", 0.8), kerchief: mat("#b0182a"),
  glass: mat("#e8f8ff", 0.05, { transparent: true, opacity: 0.22, emissive: "#6fb8e0", emissiveIntensity: 0.35, depthWrite: false }),
  steel: mat("#b9c2d0", 0.3, { metalness: 0.8 }), diver: mat("#d9b23b", 0.35, { metalness: 0.7 }),
  cyan: mat("#0a2a33", 0.4, { emissive: "#20e3ff", emissiveIntensity: 2 }),
  pink: mat("#33061f", 0.4, { emissive: "#ff2a9d", emissiveIntensity: 2 }),
};

function part(parent, g, m, [x, y, z = 0], { rx = 0, ry = 0, rz = 0, s } = {}) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  if (s) o.scale.set(...(Array.isArray(s) ? s : [s, s, s]));
  o.castShadow = false;
  parent.add(o);
  return o;
}

// Anclajes: upper = jinete; head = cabeza de la montura; neck = base del cuello.
const HEAD = [0.56, 0.21];
const OUTFITS = {
  xmas({ upper, neck, head, horseBody }) {
    part(upper, G.cone, M.red, [0.5, 0.36], { rz: 0.55 });
    part(upper, G.brim, M.white, [HEAD[0], 0.25], { rx: Math.PI / 2, ry: -0.3 });
    part(upper, G.pom, M.white, [0.42, 0.47]);
    for (const s of [1, -1]) {
      part(head, G.antler, M.antler, [-0.19, 0.38, s * 0.13], { rx: s * 0.5, rz: 0.3 });
      part(head, G.tine, M.antler, [-0.13, 0.43, s * 0.18], { rx: s * 0.6, rz: -0.7 });
      part(head, G.tine, M.antler, [-0.24, 0.51, s * 0.21], { rx: s * 0.2, rz: 0.9 });
    }
    if (!horseBody) return;
    part(head, G.nose, M.rudolph, [0.54, -0.23], {});
    part(neck, G.collar, M.red, [0.27, 0.27], { rx: Math.PI / 2, ry: 0.75 });
    for (const s of [1, -1]) part(neck, G.bell, M.gold, [0.4, 0.15, s * 0.19]);
  },
  western({ upper, neck, horseBody }) {
    part(upper, G.wide, M.leather, [HEAD[0], 0.29], { rz: -0.3 });
    part(upper, G.crown, M.leather, [0.58, 0.36], { rz: -0.3 });
    part(upper, G.scarf, M.kerchief, [0.45, 0.17], { rz: 0.9, ry: Math.PI / 2 });
    if (horseBody) part(neck, G.collar, M.leather, [0.3, 0.3], { rx: Math.PI / 2, ry: 0.75, s: [1, 1, 1.6] });
  },
  // bomberos: casco amarillo con visera
  fire({ upper, head }) {
    part(upper, G.wide, M.gold, [HEAD[0], 0.28], { rz: -0.25, s: [0.75, 1, 0.75] });
    part(upper, G.crown, M.gold, [0.55, 0.32], { rz: -0.25, s: [1.15, 0.8, 1.15] });
    part(head, G.wide, M.red, [0, 0.27], { rz: -0.5, s: [0.7, 1.6, 0.7] });
    part(head, G.crown, M.red, [0.03, 0.33], { rz: -0.5 });
  },
  // guindas y crema en la cabeza
  candy({ upper, head }) {
    part(upper, G.pom, M.white, [0.53, 0.34], { s: [2.6, 1.7, 2.6] });
    part(upper, G.nose, M.red, [0.52, 0.43]);
    part(head, G.pom, M.white, [0, 0.27], { s: [3, 1.8, 3] });
    part(head, G.nose, M.red, [0.02, 0.38], { s: 1.2 });
  },
  space({ upper, head }) {
    part(upper, G.bowl, M.glass, [0.59, 0.22]);
    part(upper, G.tank, M.steel, [0.16, 0.24, 0.07], { rz: -1.2 });
    part(upper, G.tank, M.steel, [0.16, 0.24, -0.07], { rz: -1.2 });
    part(head, G.bowl, M.glass, [0.18, -0.04], { s: [2.3, 1.8, 1.4], rz: -0.6 });
  },
  scuba({ upper, head }) {
    part(upper, G.bowl, M.glass, [0.59, 0.22], { s: 0.95 });
    part(upper, G.band, M.diver, [0.52, 0.12], { rx: Math.PI / 2, ry: 0.6, s: 1.7 });
    part(upper, G.tank, M.diver, [0.14, 0.25], { rz: -1.2, s: 1.3 });
    part(upper, G.pipe, M.diver, [0.42, 0.28], {});
    part(head, G.scarf, M.diver, [0.5, -0.21], { ry: Math.PI / 2, rz: -0.6, s: [1.6, 1.6, 1] });
  },
  neon({ upper, neck, head, inner, tail2, horseBody }) {
    part(upper, G.visor, M.cyan, [0.65, 0.22], {});
    part(upper, G.band, M.pink, [HEAD[0], 0.22], { rz: -0.35, rx: Math.PI / 2, s: 1.3 });
    part(head, G.visor, M.pink, [0.11, 0.05], { s: [1.2, 1, 1.15] });
    part(tail2, G.band, M.pink, [-0.04, -0.18], { rx: Math.PI / 2 });
    if (!horseBody) return;
    part(neck, G.collar, M.cyan, [0.3, 0.3], { rx: Math.PI / 2, ry: 0.75 });
    part(inner, G.stripe, M.cyan, [0.5, 1.33], { ry: Math.PI / 2, s: [1, 1.18, 1] });
    part(inner, G.stripe, M.pink, [-0.55, 1.37], { ry: Math.PI / 2, s: [1.04, 1.2, 1] });
  },
};

export function dress(horse, outfit) {
  OUTFITS[outfit]?.(horse);
}
