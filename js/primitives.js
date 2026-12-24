// Piezas básicas con las que se arman monturas y jinetes.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const UP = new THREE.Vector3(0, 1, 0);
const shared = (g) => ((g.userData.shared = true), g);

export const SPHERE = shared(new THREE.SphereGeometry(1, 22, 14));
/** Esfera con los polos en el eje x: las franjas de una textura quedan verticales. */
export const SPHERE_X = shared(new THREE.SphereGeometry(1, 22, 14).rotateZ(Math.PI / 2));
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
