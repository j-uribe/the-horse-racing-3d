import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { buildMountains, scatter, instances } from "../scenery.js";
import { std, glow, add, buildLake, canvasTexture, speckle, ambient, all } from "./common.js";
import { mulberry32 } from "../rng.js";
import { CENTER } from "../track.js";

const TAU = Math.PI * 2;

function earthTexture() {
  return canvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = "#1c57b8"; g.fillRect(0, 0, w, h);
    const rnd = mulberry32(3);
    const blob = (x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, r, r * (0.4 + rnd() * 0.5), rnd() * 3, 0, TAU); g.fill(); };
    for (let i = 0; i < 90; i++) {
      const cx = rnd() * w, cy = 40 + rnd() * (h - 80);
      for (let j = 0; j < 5; j++) blob(cx + (rnd() - 0.5) * 45, cy + (rnd() - 0.5) * 30, 5 + rnd() * 16, rnd() < 0.7 ? "#3f8c4a" : "#b59a62");
      if (i % 9 === 0) i += 2;
    }
    for (let i = 0; i < 260; i++) blob(rnd() * w, rnd() * h, 3 + rnd() * 14, "rgba(255,255,255,0.35)");
    g.fillStyle = "#f2f6ff"; g.fillRect(0, 0, w, 16); g.fillRect(0, h - 16, w, 16);
  });
}

// cohete que despega cada tanto desde el césped interior
function rocket(parent, x, z) {
  const base = add(parent, new THREE.CylinderGeometry(9, 10, 0.6, 24), std("#4a4f5c", 0.6, { metalness: 0.5 }), x, 0.3, z);
  base.receiveShadow = true;
  const g = new THREE.Group();
  const hull = std("#eef1f7", 0.35, { metalness: 0.4 }), red = std("#d7263d", 0.4);
  add(g, new THREE.CylinderGeometry(2, 2.4, 14, 20), hull, 0, 9, 0, true);
  add(g, new THREE.ConeGeometry(2, 5, 20), red, 0, 18.5, 0, true);
  for (let i = 0; i < 4; i++) {
    const fin = add(g, new THREE.BoxGeometry(0.3, 5, 3), red, 0, 4, 0, true);
    fin.position.set(Math.cos((i * TAU) / 4) * 3, 4, Math.sin((i * TAU) / 4) * 3); fin.rotation.y = -(i * TAU) / 4 + Math.PI / 2;
  }
  add(g, new THREE.SphereGeometry(0.9, 16, 12), glow("#7fd8ff", 1.2), 0, 12, 1.55);
  const flame = add(g, new THREE.ConeGeometry(1.7, 8, 14), new THREE.MeshBasicMaterial({ color: "#ffb13b", transparent: true, opacity: 0.9 }), 0, -2, 0);
  flame.rotation.x = Math.PI;
  const core = add(g, new THREE.ConeGeometry(0.9, 4.5, 12), new THREE.MeshBasicMaterial({ color: "#fff6c0" }), 0, 0, 0);
  core.rotation.x = Math.PI;
  const light = new THREE.PointLight("#ff9b3b", 0, 120); light.position.y = -1; g.add(light);
  g.position.set(x, 0.6, z);
  parent.add(g);
  return (time) => {
    const u = (time + 6) % 24;
    const lift = u < 9 ? 0 : (u - 9) ** 2.4 * 1.6;
    g.position.y = 0.6 + lift;
    const firing = u > 7.5 && lift < 700;
    flame.visible = core.visible = firing;
    flame.scale.setScalar(0.8 + Math.sin(time * 40) * 0.15);
    light.intensity = firing ? 900 : 0;
    g.position.x = x + (u > 7.5 && u < 10 ? Math.sin(time * 60) * 0.25 : 0);
  };
}

function ufo(parent) {
  const g = new THREE.Group();
  add(g, new THREE.SphereGeometry(1, 28, 10), std("#9aa6bd", 0.25, { metalness: 0.8, fog: false })).scale.set(7, 1.4, 7);
  add(g, new THREE.SphereGeometry(2.6, 20, 10, 0, TAU, 0, Math.PI / 2), std("#8ff0d0", 0.1, { transparent: true, opacity: 0.6, fog: false }), 0, 0.8, 0);
  add(g, new THREE.SphereGeometry(1, 10, 8), glow("#46e05a", 0.8), 0, 1.8, 0);
  const lamps = Array.from({ length: 10 }, (_, i) => add(g, new THREE.SphereGeometry(0.45, 8, 6), glow("#ffe14a", 2), Math.cos((i * TAU) / 10) * 6.4, -0.2, Math.sin((i * TAU) / 10) * 6.4));
  parent.add(g);
  return (time) => {
    g.position.set(CENTER.x + 90 + Math.sin(time * 0.31) * 150, 17 + Math.sin(time * 1.1) * 4, CENTER.z - 30 + Math.cos(time * 0.23) * 40);
    g.rotation.set(Math.sin(time) * 0.1, time * 1.5, Math.cos(time * 0.8) * 0.1);
    lamps.forEach((l, i) => (l.visible = Math.floor(time * 8 + i) % 3 !== 0));
  };
}

export default {
  key: "moon",
  label: "La Luna",
  icon: "🌕",
  glow: 0.35,
  surface: "Regolito",
  outfit: "space",
  weather: "Lluvia de meteoritos",
  rainLine: "¡Alerta! Lluvia de meteoritos sobre la pista lunar.",
  welcome: "Transmitimos en directo desde el Mar de la Tranquilidad.",
  bounce: 0.3,
  turf: { base: "#8e8f97", stripe: "#9a9ba3", specks: ["rgba(40,42,55,.35)", "rgba(230,232,240,.3)"] },
  ground: { base: "#74757e", specks: ["rgba(35,36,48,.4)", "rgba(210,212,222,.3)"] },
  wear: "#4b4c58",
  clods: ["#b8bac4", "#80828e"],
  roof: "#343a55",
  rail: "#cfe6ff",
  hedge: "#565a6c",
  stars: true,
  hours: {
    day: { sky: ["#000005", "#060818", "#151a33"], rainSky: ["#0a0205", "#22080c", "#45140f"], fog: "#151a2c", rainFog: "#3a1512", hemi: ["#cbd6f8", "#55586e", 1.35], sun: ["#ffffff", 2.9] },
    dusk: { sky: ["#000005", "#140a26", "#3d1c3d"], rainSky: ["#0a0205", "#22080c", "#45140f"], fog: "#221530", rainFog: "#3a1512", hemi: ["#dcc4f4", "#4a3c60", 1.2], sun: ["#ffcf9e", 2.5] },
    night: { sky: ["#000003", "#02030a", "#080c1c"], rainSky: ["#0a0205", "#1a0609", "#30100c"], fog: "#080b16", rainFog: "#2a100e", hemi: ["#93a8e0", "#2a2d44", 0.95], sun: ["#cfe0ff", 1.8], stars: true },
  },
  fogRange: [400, 2600],
  build(group) {
    buildLake(group, std("#5d5e68", 1), std("#33343d", 1));
    buildMountains(group, [
      { radius: 1450, depth: 420, height: 120, snowLine: 2, low: "#4d4e5a", rock: "#8b8d99", snow: "#ffffff" },
      { radius: 1080, depth: 240, height: 45, snowLine: 2, low: "#56575f", rock: "#72737e", snow: "#ffffff" },
    ]);
    // cráteres y rocas
    const rim = std("#a3a4ad", 1, { flatShading: true });
    instances(group, new THREE.TorusGeometry(1, 0.22, 6, 20).rotateX(Math.PI / 2), rim,
      scatter(mulberry32(41), 180, { insideShare: 0.2 }).map((t) => { const s = 1 + t.shade * t.shade * (t.inside ? 3 : 10); return { ...t, sx: s, sy: s * 0.7 }; }), false);
    instances(group, new THREE.IcosahedronGeometry(1, 0), std("#8a8b95", 1, { flatShading: true }),
      scatter(mulberry32(42), 340).map((t) => { const s = 0.3 + t.shade * t.shade * 2.2; return { ...t, y: s * 0.3, sx: s, sy: s * 0.7 }; }));
    // cúpulas habitadas
    for (const t of scatter(mulberry32(43), 14, { insideShare: 0.15, near: 45, reach: 120 })) {
      const s = t.inside ? 5 : 8 + t.shade * 8;
      add(group, new THREE.SphereGeometry(s, 20, 10, 0, TAU, 0, Math.PI / 2), std("#bfe6ff", 0.1, { metalness: 0.3, transparent: true, opacity: 0.45 }), t.x, 0, t.z);
      add(group, new THREE.CylinderGeometry(s * 1.02, s * 1.02, 0.8, 24), glow("#ffd98a", 0.9), t.x, 0.4, t.z);
    }
    // la Tierra en el cielo
    const earth = add(group, new THREE.SphereGeometry(105, 48, 32), new THREE.MeshBasicMaterial({ map: earthTexture(), fog: false, color: "#d8e4ff" }), CENTER.x - 170, 165, CENTER.z - 1350);
    earth.rotation.z = 0.4;
    add(group, new THREE.SphereGeometry(113, 48, 32), new THREE.MeshBasicMaterial({ color: "#4fa4ff", transparent: true, opacity: 0.18, fog: false, side: THREE.BackSide }), earth.position.x, earth.position.y, earth.position.z);
    const fly = all(rocket(group, CENTER.x + 105, CENTER.z + 8), ufo(group));
    // meteoritos cuando "llueve"
    const meteors = ambient(group, { count: 260, color: "#ff8a3b", size: 1.1, velocity: [-9, -16, 2], height: 40, additive: true });
    const meteorPoints = group.children[group.children.length - 1];
    return {
      update: (time, dt, focus, storm) => {
        fly(time);
        earth.rotation.y = time * 0.04;
        meteorPoints.visible = storm;
        if (storm) meteors(time, dt, focus);
      },
    };
  },
};
