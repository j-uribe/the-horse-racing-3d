// Piezas compartidas por los mundos.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { LAKE } from "../scenery.js";
import { CENTER } from "../track.js";

const TAU = Math.PI * 2;

export const std = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
/** Material que brilla con su propio color (luces, neón). */
export const glow = (color, intensity = 1.6) => new THREE.MeshStandardMaterial({ color: "#111111", emissive: color, emissiveIntensity: intensity, roughness: 0.6 });

export function add(parent, geometry, material, x = 0, y = 0, z = 0, shadows = false) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = shadows;
  parent.add(m);
  return m;
}

export function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

export function speckle(g, w, h, colors, count, size) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = colors[i % colors.length];
    g.fillRect(Math.random() * w, Math.random() * h, size, size);
  }
}

/** Laguna (o cráter, o piscina de neón) en el césped interior. */
export function buildLake(parent, shore, water) {
  for (const [material, grow, y] of [[shore, 4, 0.02], [water, 0, 0.04]]) {
    if (!material) continue;
    const m = add(parent, new THREE.CircleGeometry(1, 72), material, LAKE.x, y, LAKE.z);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(LAKE.rx + grow, LAKE.rz + grow * 0.75, 1);
    m.receiveShadow = true;
  }
}

/**
 * Partículas ambientales que envuelven la cámara: nieve, burbujas, polvo…
 * velocity: [x, y, z] en m/s; sway: vaivén lateral.
 */
export function ambient(parent, { count, color, size, velocity, sway = 0, height = 22, opacity = 0.9, additive = false }) {
  const dot = canvasTexture(32, 32, (g) => {
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 15);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.6, "rgba(255,255,255,0.8)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  });
  const span = 70;
  const data = Array.from({ length: count }, () => ({ x: (Math.random() - 0.5) * span, y: Math.random() * height, z: (Math.random() - 0.5) * span, ph: Math.random() * TAU }));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color, size, map: dot, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  }));
  points.frustumCulled = false;
  parent.add(points);
  const wrap = (v, lo, size) => ((((v - lo) % size) + size) % size) + lo;
  return (time, dt, focus, storm = 1) => {
    const p = geo.attributes.position;
    data.forEach((d, i) => {
      d.x = wrap(d.x + (velocity[0] * storm + Math.sin(time * 1.3 + d.ph) * sway) * dt, -span / 2, span);
      d.y = wrap(d.y + velocity[1] * storm * dt, 0, height);
      d.z = wrap(d.z + velocity[2] * storm * dt, -span / 2, span);
      p.setXYZ(i, focus.x + d.x, d.y, focus.z + d.z);
    });
    p.needsUpdate = true;
  };
}

/** Algo que cruza el cielo cada cierto tiempo, a lo largo de la pista. */
export function flyby(object, { period, height, z = CENTER.z, from = -520, to = 320, offset = 0, bob = 1.5 }) {
  return (time) => {
    const u = ((time + offset) % period) / period;
    object.position.set(from + (to - from) * u, height + Math.sin(time * 2) * bob, z);
  };
}

/** Une varias funciones de animación en una. */
export const all = (...updates) => (...args) => updates.forEach((u) => u && u(...args));
