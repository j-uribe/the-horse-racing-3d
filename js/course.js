// La escenografía de la pista loca: rizo, vallas y aro de fuego.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { COURSE, warp } from "./obstacles.js";
import { RAIL_OUT, trackXZ, headingAngle } from "./track.js";
import { canvasTexture } from "./canvas-texture.js";

const TAU = Math.PI * 2;
const V3 = THREE.Vector3;
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });

function box(parent, w, h, d, material, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

/** Punto del mundo a "lift" metros sobre la pista, del lado de arriba (en lo alto del rizo, hacia abajo). */
export function onPath(s, off, lift) {
  const { ds, side, y, pitch } = warp(s);
  const p = trackXZ(s + ds, off + side), h = trackXZ(s + ds + 1, off + side);
  const fx = h.x - p.x, fz = h.z - p.z;
  return new V3(p.x - fx * Math.sin(pitch) * lift, y + Math.cos(pitch) * lift, p.z - fz * Math.sin(pitch) * lift);
}

const Y = new V3(), Z = new V3(), basis = new THREE.Matrix4();

/** Orienta un objeto (que mira hacia +x) siguiendo la pista a los s metros. */
export function alignTo(object, s, off) {
  const ahead = onPath(s + 0.4, off, 0), X = ahead.sub(onPath(s - 0.4, off, 0)).normalize();
  Y.copy(onPath(s, off, 1)).sub(onPath(s, off, 0));
  Y.addScaledVector(X, -Y.dot(X)).normalize();
  object.quaternion.setFromRotationMatrix(basis.makeBasis(X, Y, Z.crossVectors(X, Y)));
}

// cinta que sigue el rizo, entre dos distancias a la baranda
function ribbon(offA, offB, lift, material, steps = 180) {
  const { from, length } = COURSE.loop;
  const pos = [], uv = [], idx = [];
  for (let k = 0; k <= steps; k++) {
    const s = from + (length * k) / steps;
    const on = Math.min(from + length - 0.001, Math.max(from + 0.001, s));
    for (const [j, off] of [offA, offB].entries()) {
      const p = onPath(on, off, lift);
      pos.push(p.x, p.y, p.z);
      uv.push(j, (length * k) / steps / 8);
    }
    if (k < steps) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material);
  mesh.receiveShadow = mesh.castShadow = true;
  return mesh;
}

function loopTrack(group) {
  const turf = canvasTexture(64, 64, (c, w, h) => {
    c.fillStyle = "#3f8f4a"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#4fa65a"; c.fillRect(0, 0, w, h / 2);
    c.fillStyle = "#ffffff"; c.fillRect(w * 0.49, 0, w * 0.02, h * 0.45);
    c.fillStyle = "#ffd23b"; c.fillRect(0, h * 0.72, w, h * 0.06);
  });
  turf.wrapS = turf.wrapT = THREE.RepeatWrapping;
  const kerb = canvasTexture(8, 64, (c, w, h) => {
    c.fillStyle = "#f4f1e8"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#d7263d"; c.fillRect(0, 0, w, h / 2);
  });
  kerb.wrapS = kerb.wrapT = THREE.RepeatWrapping;
  const sides = { side: THREE.DoubleSide };
  group.add(ribbon(-0.2, RAIL_OUT + 0.2, -0.12, std("#ffffff", { map: turf, ...sides, emissive: "#2c6434" })));
  const paint = std("#ffffff", { map: kerb, ...sides, emissive: "#3a2222" });
  for (const [a, b] of [[-1.1, -0.2], [RAIL_OUT + 0.2, RAIL_OUT + 1.1]]) group.add(ribbon(a, b, 0.05, paint));
  // columnas de acero que sostienen el rizo, a los dos lados
  const steel = std("#c9a54b", { metalness: 0.6, roughness: 0.35 });
  const { from, length } = COURSE.loop;
  for (const u of [0.2, 0.34, 0.5, 0.66, 0.8]) {
    const s = from + length * u, { ds, side, y } = warp(s);
    for (const off of [-1.4, RAIL_OUT + 1.4]) {
      const p = trackXZ(s + ds, off + side);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, y, 10), steel);
      rod.position.set(p.x, y / 2, p.z);
      rod.castShadow = true;
      group.add(rod);
    }
  }
}

function hurdle(group, s) {
  const g = new THREE.Group();
  const white = std("#f4f1e8"), brush = std("#2f6b34", { roughness: 1 }), red = std("#d7263d");
  const span = RAIL_OUT - 0.6;
  box(g, 0.9, 0.75, span, brush, 0, 0.38, RAIL_OUT / 2);
  box(g, 0.34, 0.22, span, white, 0, 0.9, RAIL_OUT / 2);
  for (let z = 1.2; z < span; z += 2.4) box(g, 0.36, 0.23, 1.1, red, 0, 0.9, z);
  for (const z of [0.2, RAIL_OUT - 0.2]) {
    box(g, 0.22, 2.2, 0.22, white, 0, 1.1, z);
    box(g, 0.34, 0.34, 0.34, red, 0, 2.3, z);
  }
  const p = trackXZ(s, 0);
  g.position.set(p.x, 0, p.z);
  g.rotation.y = headingAngle(s);
  group.add(g);
}

// gran aro en llamas que abarca toda la pista
function fireRing(group) {
  const { at } = COURSE.ring;
  const g = new THREE.Group();
  const radius = RAIL_OUT / 2 + 1.1;
  const iron = std("#2a1a12", { emissive: "#ff5a12", emissiveIntensity: 0.9 });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.45, 10, 64, Math.PI), iron);
  arch.rotation.y = Math.PI / 2;
  arch.position.set(0, 0, RAIL_OUT / 2);
  g.add(arch);
  const flame = new THREE.ConeGeometry(0.55, 2.1, 7).translate(0, 0.9, 0);
  const shades = ["#e8290b", "#ff6a00", "#ffc21a"].map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false }));
  const flames = [];
  for (let k = 0; k <= 74; k++) {
    const a = (k / 74) * Math.PI;
    const f = new THREE.Mesh(flame, shades[k % 3]);
    f.position.set((k % 2) * 0.3 - 0.15, Math.sin(a) * radius, RAIL_OUT / 2 + Math.cos(a) * radius);
    g.add(f);
    flames.push(f);
  }
  const light = new THREE.PointLight("#ff7a22", 260, 45);
  light.position.set(0, radius - 2, RAIL_OUT / 2);
  g.add(light);
  const p = trackXZ(at, 0);
  g.position.set(p.x, 0, p.z);
  g.rotation.y = headingAngle(at);
  group.add(g);
  return (time) => {
    flames.forEach((f, i) => {
      const beat = Math.sin(time * 13 + i * 2.4) * 0.5 + Math.sin(time * 7.3 + i) * 0.5;
      f.scale.set(1 + beat * 0.2, 1 + beat * 0.55, 1 + beat * 0.2);
    });
    light.intensity = 260 + Math.sin(time * 17) * 60;
  };
}

/** Devuelve { group, update(time) }. */
export function buildCourse() {
  const group = new THREE.Group();
  loopTrack(group);
  for (const s of COURSE.hurdles) hurdle(group, s);
  const burn = fireRing(group);
  group.visible = false;
  return { group, update: burn };
}
