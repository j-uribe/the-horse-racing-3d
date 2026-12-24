import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { buildMountains, scatter, instances, pineGeometry } from "../scenery.js";
import { std, glow, add, buildLake, ambient, flyby, all } from "./common.js";
import { mulberry32 } from "../rng.js";
import { CENTER, RAIL_OUT, LOOP, trackXZ } from "../track.js";

const TAU = Math.PI * 2;
const LIGHTS = ["#ff3b3b", "#ffd23b", "#39ff6a", "#3bb4ff", "#ff6bd6"];

function snowman(parent, x, z, turn, s) {
  const g = new THREE.Group();
  const white = std("#f7f9fc", 0.9), coal = std("#161616", 0.6);
  add(g, new THREE.SphereGeometry(1, 16, 12), white, 0, 0.85, 0, true);
  add(g, new THREE.SphereGeometry(0.7, 16, 12), white, 0, 2.05, 0, true);
  add(g, new THREE.SphereGeometry(0.48, 16, 12), white, 0, 2.95, 0, true);
  add(g, new THREE.ConeGeometry(0.1, 0.55, 8), std("#ee7718"), 0, 2.95, 0.65).rotation.x = Math.PI / 2;
  for (const dx of [-0.16, 0.16]) add(g, new THREE.SphereGeometry(0.06, 8, 6), coal, dx, 3.1, 0.44);
  add(g, new THREE.CylinderGeometry(0.34, 0.34, 0.5, 16), coal, 0, 3.6, 0);
  add(g, new THREE.CylinderGeometry(0.55, 0.55, 0.07, 16), coal, 0, 3.36, 0);
  add(g, new THREE.TorusGeometry(0.5, 0.11, 8, 20), std("#c8202a"), 0, 2.55, 0).rotation.x = Math.PI / 2;
  g.position.set(x, 0, z); g.rotation.y = turn; g.scale.setScalar(s);
  parent.add(g);
}

// árbol de Navidad gigante con guirnalda, esferas y estrella
function bigTree(parent, x, z) {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(1.2, 1.5, 4, 10), std("#4a3626"), 0, 2, 0);
  const green = std("#1f5c38", 1, { flatShading: true });
  const tiers = [[11, 10, 8], [9, 9, 13], [7, 8, 17.5], [4.8, 7, 21.5]];
  for (const [r, h, y] of tiers) add(g, new THREE.ConeGeometry(r, h, 16), green, 0, y, 0, true);
  const bulbs = [];
  const rnd = mulberry32(25);
  for (let i = 0; i < 420; i++) {
    const [r, h, y] = tiers[i % tiers.length];
    const u = rnd() * 0.92, a = rnd() * TAU, rr = r * (1 - u) + 0.15;
    bulbs.push({ x: Math.cos(a) * rr, y: y - h / 2 + u * h, z: Math.sin(a) * rr, sx: rnd() < 0.15 ? 0.5 : 0.24, color: LIGHTS[i % LIGHTS.length] });
  }
  const lights = instances(g, new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial(), bulbs, false);
  const star = add(g, new THREE.OctahedronGeometry(1.7), glow("#ffd23b", 3), 0, 27, 0);
  const halo = new THREE.PointLight("#ffd9a0", 600, 90); halo.position.y = 14; g.add(halo);
  g.position.set(x, 0, z);
  parent.add(g);
  const C = new THREE.Color();
  let last = -1;
  return (time) => {
    star.rotation.y = time;
    const beat = Math.floor(time * 2.5);
    if (beat === last) return;
    last = beat;
    bulbs.forEach((b, i) => lights.setColorAt(i, C.set(LIGHTS[(i + beat) % LIGHTS.length])));
    lights.instanceColor.needsUpdate = true;
  };
}

// trineo del Viejito Pascuero tirado por renos, cruzando el cielo
function sleigh(parent) {
  const g = new THREE.Group();
  const red = std("#c8202a", 0.5, { fog: false }), gold = std("#e0b23b", 0.4, { fog: false }), fur = std("#7a5233", 1, { fog: false });
  add(g, new THREE.BoxGeometry(5, 2, 2.6), red, 0, 0.2, 0);
  add(g, new THREE.BoxGeometry(1.2, 3, 2.6), red, -2.6, 1, 0);
  for (const z of [-1.4, 1.4]) add(g, new THREE.BoxGeometry(6.5, 0.25, 0.2), gold, 0.2, -1.6, z);
  add(g, new THREE.SphereGeometry(1.2, 14, 10), red, -1.4, 2, 0);
  add(g, new THREE.SphereGeometry(0.75, 14, 10), std("#f0c7a5", 0.8, { fog: false }), -1.3, 3.5, 0);
  add(g, new THREE.SphereGeometry(0.6, 12, 8), std("#ffffff", 1, { fog: false }), -0.9, 3.1, 0);
  add(g, new THREE.ConeGeometry(0.75, 1.6, 12), red, -1.6, 4.5, 0).rotation.z = 0.5;
  add(g, new THREE.SphereGeometry(1.4, 12, 10), std("#6b4a2b", 1, { fog: false }), -3.4, 1.8, 0);
  const deer = [];
  for (let k = 0; k < 3; k++) {
    for (const z of [-1.3, 1.3]) {
      const d = new THREE.Group();
      add(d, new THREE.CapsuleGeometry(0.55, 1.4, 4, 10), fur, 0, 0, 0).rotation.z = Math.PI / 2;
      add(d, new THREE.CapsuleGeometry(0.25, 0.8, 4, 8), fur, 1.1, 0.7, 0).rotation.z = -0.7;
      add(d, new THREE.CapsuleGeometry(0.25, 0.4, 4, 8), fur, 1.6, 1.15, 0).rotation.z = Math.PI / 2;
      add(d, new THREE.SphereGeometry(0.16, 8, 6), glow(k === 2 && z > 0 ? "#ff2222" : "#3a2417", 2), 2.05, 1.15, 0);
      for (const side of [-0.2, 0.2]) add(d, new THREE.CylinderGeometry(0.05, 0.05, 1, 5), gold, 1.35, 1.8, side).rotation.z = 0.4;
      const legs = [-0.7, -0.45, 0.45, 0.7].map((x) => add(d, new THREE.CylinderGeometry(0.1, 0.07, 1.3, 6), fur, x, -0.9, x % 0.5 ? 0.25 : -0.25));
      d.position.set(5.5 + k * 3.8, 0, z);
      g.add(d);
      deer.push({ d, legs, ph: k + z });
    }
  }
  add(g, new THREE.BoxGeometry(12, 0.06, 0.06), gold, 7, 0.4, 0);
  const trail = [];
  const sparkle = new THREE.MeshBasicMaterial({ color: "#fff3b0", transparent: true, opacity: 0.85, fog: false });
  for (let i = 0; i < 40; i++) trail.push(add(g, new THREE.OctahedronGeometry(0.28), sparkle, -4 - i * 1.1, 0, 0));
  g.scale.setScalar(2.4);
  parent.add(g);
  const move = flyby(g, { period: 20, height: 21, z: -150, from: -520, to: 220, offset: 8 });
  return (time) => {
    move(time);
    deer.forEach((r) => { r.d.position.y = Math.sin(time * 6 + r.ph) * 0.5; r.legs.forEach((l, i) => (l.rotation.z = Math.sin(time * 9 + i + r.ph) * 0.6)); });
    trail.forEach((s, i) => { s.position.y = Math.sin(time * 5 - i * 0.5) * (0.3 + i * 0.04); s.rotation.y = time * 4 + i; s.scale.setScalar(Math.max(0.1, 1 - i / 42) * (0.7 + 0.5 * Math.sin(time * 12 + i * 2))); });
  };
}

export default {
  key: "xmas",
  label: "Navidad",
  icon: "🎄",
  surface: "Nieve",
  outfit: "xmas",
  weather: "Ventisca",
  rainLine: "¡Ventisca! La nieve pega de lado y nadie ve nada.",
  welcome: "¡Feliz Navidad desde el hipódromo nevado!",
  turf: { base: "#dfe7f2", stripe: "#eef3fb", specks: ["rgba(150,170,200,.35)", "rgba(255,255,255,.7)"] },
  ground: { base: "#e8eef7", specks: ["rgba(160,180,210,.35)", "rgba(255,255,255,.8)"] },
  wear: "#9aa9c4",
  clods: ["#ffffff", "#dbe6f5"],
  roof: "#8e1f2a",
  hours: {
    day: { sky: ["#6f9fd6", "#c4d9ee", "#f1f4f8"], fog: "#e3ecf6", hemi: ["#e8f1ff", "#8fa3c0", 1.0], sun: ["#fff3df", 1.9] },
    dusk: { sky: ["#232b5e", "#8a6aa8", "#ffc4a8"], fog: "#c2a7bd", hemi: ["#d9c4ff", "#4a4f78", 0.9], sun: ["#ffb084", 2.0], lamps: 0.7 },
    night: { hemi: ["#8aa0d8", "#2a3352", 0.7], sun: ["#cfdcff", 1.6] },
  },
  build(group) {
    buildLake(group, std("#f4f8ff", 1), std("#a9d3ee", 0.08, { metalness: 0.35 }));
    const mountains = buildMountains(group, [
      { radius: 1500, depth: 420, height: 460, snowLine: 0.3, low: "#7f92b4", rock: "#98a6c2", snow: "#ffffff" },
      { radius: 1120, depth: 260, height: 180, snowLine: 0.25, low: "#8fa3bd", rock: "#b9c8de", snow: "#f4f8ff" },
    ]);
    // pinos nevados: copa verde y un manto blanco encima
    const spots = scatter(mulberry32(12), 520);
    const pine = pineGeometry();
    const size = (t) => (t.inside ? 1.3 : 2) + t.shade * 1.8;
    const green = std("#ffffff", 1, { vertexColors: true, flatShading: true });
    instances(group, pine, green, spots.map((t) => ({ ...t, y: size(t) * 1.6, sx: size(t), sy: size(t) * 1.6, color: "#2b5c48" })));
    instances(group, pine, green, spots.map((t) => ({ ...t, y: size(t) * 2.15, sx: size(t) * 0.72, sy: size(t) * 1.3, color: "#f2f7ff" })), false);
    // guirnaldas de luces en los árboles cercanos a la pista
    const bulbs = [];
    const rnd = mulberry32(31);
    for (const t of spots.filter((t) => t.inside || t.off < RAIL_OUT + 70)) {
      const k = size(t);
      for (let i = 0; i < 14; i++) {
        const u = rnd(), a = rnd() * TAU, r = k * (1 - u) * 0.95;
        bulbs.push({ x: t.x + Math.cos(a) * r, y: k * 0.8 + u * k * 2.2, z: t.z + Math.sin(a) * r, sx: 0.16, color: LIGHTS[i % LIGHTS.length] });
      }
    }
    instances(group, new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial(), bulbs, false);
    for (let k = 0; k < 16; k++) {
      const p = trackXZ((k + 0.4) * (LOOP / 16), -5.4);
      snowman(group, p.x, p.z, Math.atan2(-p.x + CENTER.x, -p.z + CENTER.z) + Math.PI, 0.75);
    }
    // regalos bajo el árbol gigante
    const tree = { x: CENTER.x + 95, z: CENTER.z + 14 };
    const rg = mulberry32(8);
    const gifts = Array.from({ length: 40 }, (_, i) => {
      const a = rg() * TAU, r = 8 + rg() * 7, s = 1 + rg() * 1.8;
      return { x: tree.x + Math.cos(a) * r, y: s / 2, z: tree.z + Math.sin(a) * r, sx: s, turn: rg() * TAU, color: LIGHTS[i % LIGHTS.length] };
    });
    instances(group, new THREE.BoxGeometry(1, 1, 1), std("#ffffff", 0.5), gifts);
    instances(group, new THREE.BoxGeometry(1.04, 1.04, 0.18), std("#fdf6e3", 0.4), gifts.map((g) => ({ ...g, color: null })), false);
    const snow = ambient(group, { count: 2600, color: "#ffffff", size: 0.22, velocity: [-0.8, -2.2, 0.3], sway: 0.8 });
    const animate = all(bigTree(group, tree.x, tree.z), sleigh(group));
    return {
      tint: (hourTint) => mountains.color.set(hourTint),
      update: (time, dt, focus, storm) => { animate(time); snow(time, dt, focus, storm ? 4.5 : 1); },
    };
  },
};
