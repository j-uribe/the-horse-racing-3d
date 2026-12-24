// Piezas básicas con las que se arman monturas y jinetes.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const UP = new THREE.Vector3(0, 1, 0);
const shared = (g) => ((g.userData.shared = true), g);

export const SPHERE = shared(new THREE.SphereGeometry(1, 22, 14));
// Las geometrías se comparten entre carreras: una por cada combinación de medidas.
const cache = new Map();
function cached(key, make) {
  if (!cache.has(key)) cache.set(key, shared(make()));
  return cache.get(key);
}
const capsuleGeo = (r, len) => cached(`capsule|${r}|${len.toFixed(3)}`, () => new THREE.CapsuleGeometry(r, len, 6, 14));
export const cone = (r, h, sides = 10) => cached(`cone|${r}|${h}|${sides}`, () => new THREE.ConeGeometry(r, h, sides));
export const box = (x, y, z) => cached(`box|${x}|${y}|${z}`, () => new THREE.BoxGeometry(x, y, z));
export const cylinder = (top, bottom, h, sides = 12) => cached(`cylinder|${top}|${bottom}|${h}|${sides}`, () => new THREE.CylinderGeometry(top, bottom, h, sides));
export const torus = (r, tube, arc) => cached(`torus|${r}|${tube}|${arc}`, () => new THREE.TorusGeometry(r, tube, 8, 24, arc));

export const std = (color, roughness = 0.55, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const common = (color, roughness, extra) => {
  const m = std(color, roughness, extra);
  SHARED_MATS.add(m);
  return m;
};
export const SHARED_MATS = new Set();
export const SKIN = common("#e2b996", 0.7), BLACK = common("#141110", 0.45), PANTS = common("#ece8de", 0.8);
export const TACK = common("#1c1410", 0.5), HOOF = common("#141110", 0.6), GLOVE = common("#f2f2ee", 0.7);
export const IVORY = common("#f3ead2", 0.5), PINK = common("#e98a96", 0.7), GOLD = common("#f0c24a", 0.25, { metalness: 0.75, emissive: "#5a4000" });

export function mesh(parent, geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
/** Pieza con posición y rotación en z (y x) directas. */
export function piece(parent, geo, mat, [x, y, z = 0], rz = 0, rx = 0) {
  const m = mesh(parent, geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, 0, rz);
  return m;
}
export function blob(parent, pos, scale, mat, geo = SPHERE) {
  const m = mesh(parent, geo, mat);
  m.position.set(pos[0], pos[1], pos[2] || 0); m.scale.set(scale[0], scale[1], scale[2]);
  return m;
}
export function capsule(parent, a, b, r, mat, squash) {
  const va = new THREE.Vector3(a[0], a[1], a[2] || 0), vb = new THREE.Vector3(b[0], b[1], b[2] || 0);
  const d = vb.clone().sub(va);
  const m = mesh(parent, capsuleGeo(r, Math.max(0.001, d.length())), mat);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  if (squash) m.scale.set(1, 1, squash);
  return m;
}
export function group(parent, pos) {
  const g = new THREE.Group(); g.position.set(pos[0], pos[1], pos[2] || 0); parent.add(g); return g;
}

// Catmull-Rom: pasa suavemente por las estaciones.
const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);

function loftGeometry(stations, sides, steps) {
  const rings = [];
  for (let i = 0; i < stations.length - 1; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => stations[Math.max(0, Math.min(stations.length - 1, i + k))]);
    for (let s = 0; s <= (i === stations.length - 2 ? steps : steps - 1); s++) {
      rings.push(b.map((_, k) => spline(a[k], b[k], c[k], d[k], s / steps)));
    }
  }
  const pos = [], uv = [], idx = [];
  rings.forEach(([x, y, z, ry, rz], i) => {
    // el anillo se pone perpendicular al recorrido, en el plano xy
    const prev = rings[Math.max(0, i - 1)], next = rings[Math.min(rings.length - 1, i + 1)];
    const tx = next[0] - prev[0], ty = next[1] - prev[1], len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len, ny = tx / len;
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2, u = Math.cos(a) * Math.max(0, ry), w = Math.sin(a) * Math.max(0, rz);
      pos.push(x + nx * u, y + ny * u, z + w);
      uv.push(k / sides, i / (rings.length - 1));
    }
  });
  const row = sides + 1;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < sides; k++) {
      const a = i * row + k;
      idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  // tapas
  for (const [i, flip] of [[0, false], [rings.length - 1, true]]) {
    const center = pos.length / 3;
    pos.push(rings[i][0], rings[i][1], rings[i][2]); uv.push(0.5, i ? 1 : 0);
    for (let k = 0; k < sides; k++) {
      const a = i * row + k;
      idx.push(...(flip ? [center, a, a + 1] : [center, a + 1, a]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // la costura comparte normal para que no se note
  const n = g.attributes.normal;
  for (let i = 0; i < rings.length; i++) {
    const a = i * row, b = a + sides;
    const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
  }
  return g;
}

/**
 * Superficie continua a lo largo de estaciones [x, y, z, radioAlto, radioAncho].
 * El recorrido se dobla en el plano xy.
 */
export function loft(parent, stations, mat, { sides = 16, steps = 4 } = {}) {
  const key = `loft|${sides}|${steps}|${stations.map((s) => s.map((v) => v.toFixed(3)).join()).join(";")}`;
  return mesh(parent, cached(key, () => loftGeometry(stations, sides, steps)), mat);
}
