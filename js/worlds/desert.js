import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { buildMountains, scatter, instances } from "../scenery.js";
import { std, add, buildLake, ambient, flyby, all } from "./common.js";
import { mulberry32 } from "../rng.js";
import { CENTER } from "../track.js";

const TAU = Math.PI * 2;

function cactusGeometry() {
  const parts = [
    new THREE.CapsuleGeometry(0.28, 2.6, 4, 9).translate(0, 1.6, 0),
    new THREE.CapsuleGeometry(0.17, 0.5, 4, 8).rotateZ(Math.PI / 2).translate(0.5, 1.5, 0),
    new THREE.CapsuleGeometry(0.17, 0.9, 4, 8).translate(0.8, 2.05, 0),
    new THREE.CapsuleGeometry(0.16, 0.4, 4, 8).rotateZ(Math.PI / 2).translate(-0.45, 2.1, 0),
    new THREE.CapsuleGeometry(0.16, 0.6, 4, 8).translate(-0.7, 2.5, 0),
  ].map((g) => g.toNonIndexed());
  const pos = [], nrm = [];
  for (const g of parts) { pos.push(...g.attributes.position.array); nrm.push(...g.attributes.normal.array); g.dispose(); }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  merged.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  return merged;
}

// moái mirando la carrera: cabeza enorme, frente saliente, nariz larga y pukao
function moai(parent, x, z, turn, s) {
  const g = new THREE.Group();
  const stone = std("#a39484", 1, { flatShading: true }), shadow = std("#3a302a", 1);
  add(g, new THREE.BoxGeometry(3.6, 0.7, 2.6), std("#6f6256", 1), 0, 0.35, 0, true);
  add(g, new THREE.BoxGeometry(2.8, 1.5, 1.8), stone, 0, 1.45, 0, true);
  add(g, new THREE.CylinderGeometry(1.05, 1.2, 3.1, 4).rotateY(Math.PI / 4).scale(1, 1, 0.85), stone, 0, 3.75, 0, true);
  add(g, new THREE.BoxGeometry(1.95, 0.5, 0.7), stone, 0, 4.75, 0.6, true);
  for (const dx of [-0.46, 0.46]) add(g, new THREE.BoxGeometry(0.55, 0.3, 0.2), shadow, dx, 4.36, 0.72);
  add(g, new THREE.ConeGeometry(0.46, 1.7, 4), stone, 0, 3.75, 1.0, true);
  add(g, new THREE.BoxGeometry(0.95, 0.16, 0.3), shadow, 0, 2.75, 0.85);
  add(g, new THREE.BoxGeometry(1.1, 0.35, 0.45), stone, 0, 2.45, 0.75);
  for (const dx of [-1.08, 1.08]) add(g, new THREE.BoxGeometry(0.22, 1.5, 0.45), stone, dx, 3.8, 0, true);
  add(g, new THREE.CylinderGeometry(0.8, 0.8, 0.65, 9), std("#a44a2c", 1, { flatShading: true }), 0, 5.6, 0, true);
  g.position.set(x, 0, z); g.rotation.y = turn; g.scale.setScalar(s);
  parent.add(g);
}

// bola del desierto rodando por el interior
function tumbleweed(parent, z, speed, offset) {
  const g = add(parent, new THREE.IcosahedronGeometry(0.9, 1), new THREE.MeshBasicMaterial({ color: "#8a6a3c", wireframe: true }), 0, 0.9, z);
  return (time) => {
    const x = ((time * speed + offset) % 320) - 260;
    g.position.set(x, 0.9 + Math.abs(Math.sin(time * 3 + offset)) * 1.1, z + Math.sin(time + offset) * 2);
    g.rotation.set(time * 1.3, time * 0.7, -time * speed * 0.9);
  };
}

export default {
  key: "desert",
  label: "Atacama",
  icon: "🌵",
  surface: "Arena",
  outfit: "western",
  weather: "Tormenta de arena",
  rainLine: "¡Se levanta una tormenta de arena sobre el desierto!",
  welcome: "Bienvenidos al hipódromo del desierto de Atacama.",
  turf: { base: "#b98552", stripe: "#c59160", specks: ["rgba(90,55,30,.3)", "rgba(240,210,160,.35)"] },
  ground: { base: "#cf9f67", specks: ["rgba(140,90,50,.3)", "rgba(250,225,180,.35)"] },
  wear: "#8a5a34",
  clods: ["#a8713f", "#d4a56b"],
  roof: "#7a3b22",
  rainTint: "#d9b58a",
  rainSky: ["#8a6440", "#c39566", "#e0bd8c"],
  rainFog: "#c99c6a",
  hours: {
    day: { sky: ["#2f7fd0", "#8cc4ee", "#f6e2bd"], fog: "#f0d9b0", hemi: ["#fdf0d8", "#8a5a34", 0.85], sun: ["#fff0cc", 2.5] },
    dusk: { sky: ["#38235c", "#e0605a", "#ffc16a"], fog: "#dd8a62" },
    night: { sky: ["#03040c", "#101338", "#3a2a52"], fog: "#181430", hemi: ["#8f8ac8", "#2a1c1c", 0.55] },
  },
  build(group) {
    buildLake(group, std("#e8d3a8", 1), std("#2fa3a0", 0.1, { metalness: 0.2 }));
    const mountains = buildMountains(group, [
      { radius: 1500, depth: 420, height: 390, snowLine: 0.78, low: "#9c6a63", rock: "#b07a68", snow: "#f6ece4" },
      { radius: 1100, depth: 260, height: 150, snowLine: 2, low: "#b9713f", rock: "#c98a55", snow: "#ffffff" },
    ]);
    const rnd = mulberry32(19);
    instances(group, cactusGeometry(), std("#4d7a3a", 0.9), scatter(mulberry32(5), 260, { insideShare: 0.18 })
      .map((t) => ({ ...t, sx: (t.inside ? 0.8 : 1.2) + t.shade, color: null })));
    instances(group, new THREE.IcosahedronGeometry(1, 0), std("#a8673f", 1, { flatShading: true }), scatter(mulberry32(6), 300, { insideShare: 0.1 })
      .map((t) => { const s = 0.4 + t.shade * t.shade * (t.inside ? 1.6 : 5); return { ...t, y: s * 0.3, sx: s, sy: s * 0.65, color: t.shade > 0.5 ? "#c98a55" : "#9a5a38" }; }));
    // mesetas de roca rojiza
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + rnd() * 0.3, d = 520 + rnd() * 260, h = 30 + rnd() * 60, r = 25 + rnd() * 45;
      const x = CENTER.x + Math.cos(a) * d, z = CENTER.z + Math.sin(a) * d;
      add(group, new THREE.CylinderGeometry(r * 0.7, r, h, 7), std("#b05a36", 1, { flatShading: true }), x, h / 2 - 2, z);
      add(group, new THREE.CylinderGeometry(r * 0.72, r * 0.72, 3, 7), std("#d99a68", 1, { flatShading: true }), x, h - 1, z);
    }
    for (let k = 0; k < 7; k++) moai(group, CENTER.x + 40 + k * 17, CENTER.z - 8 + (k % 2) * 5, -0.05 + k * 0.02, 1.5 + (k % 3) * 0.25);
    // cóndor planeando
    const condor = new THREE.Group();
    const black = std("#161412", 0.9, { fog: false, side: THREE.DoubleSide });
    add(condor, new THREE.CapsuleGeometry(0.7, 2.4, 4, 8), black).rotation.z = Math.PI / 2;
    const wings = [-1, 1].map((s) => add(condor, new THREE.BoxGeometry(1.6, 0.12, 8).translate(0, 0, s * 4), black));
    add(condor, new THREE.TorusGeometry(0.6, 0.22, 6, 12), std("#f4f1e8", 1, { fog: false }), 1.3, 0.2, 0).rotation.y = Math.PI / 2;
    add(condor, new THREE.SphereGeometry(0.45, 8, 6), std("#c46a58", 1, { fog: false }), 2.1, 0.4, 0);
    condor.scale.setScalar(2);
    group.add(condor);
    const soar = flyby(condor, { period: 30, height: 20, z: -170, offset: 12, bob: 2 });
    const roll = [tumbleweed(group, -26, 9, 0), tumbleweed(group, -44, 7, 130), tumbleweed(group, -16, 11, 250)];
    const dust = ambient(group, { count: 500, color: "#e8c592", size: 0.16, velocity: [-2.5, -0.1, 0.4], sway: 0.6, height: 7, opacity: 0.55 });
    return {
      tint: (hourTint) => mountains.color.set(hourTint),
      update: all(
        (time) => { soar(time); wings.forEach((w, i) => (w.rotation.x = (i ? -1 : 1) * Math.sin(time * 1.6) * 0.14)); roll.forEach((r) => r(time)); },
        (time, dt, focus, storm) => dust(time, dt, focus, storm ? 7 : 1),
      ),
    };
  },
};
