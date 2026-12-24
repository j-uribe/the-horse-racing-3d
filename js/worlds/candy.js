// Dulcelandia: paletas, algodón de azúcar, una laguna de chocolate y una torta gigante.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { buildMountains, scatter, instances } from "../scenery.js";
import { std, glow, add, buildLake, ambient, canvasTexture, all } from "./common.js";
import { mulberry32 } from "../rng.js";
import { CENTER, LOOP, RAIL_OUT, trackXZ } from "../track.js";

const TAU = Math.PI * 2;
const CAKE = { x: CENTER.x + 165, z: CENTER.z };
const SWEETS = ["#ff4f8b", "#ffd23f", "#3ddc97", "#4cc9f0", "#b967ff", "#ff8c42"];

// espiral de paleta, del color de cada una
function swirl() {
  return canvasTexture(256, 256, (g, w) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, w);
    g.strokeStyle = "#8a8a8a"; g.lineWidth = 17; g.lineCap = "round";
    g.beginPath();
    for (let a = 0; a < TAU * 4; a += 0.12) g.lineTo(w / 2 + Math.cos(a) * a * 5, w / 2 + Math.sin(a) * a * 5);
    g.stroke();
  });
}

const stripes = (color, repeat) => canvasTexture(64, 64, (g, w, h) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
  g.fillStyle = color;
  for (let k = -2; k < 4; k++) { g.beginPath(); g.moveTo(k * 32, h); g.lineTo(k * 32 + 16, h); g.lineTo(k * 32 + 80, 0); g.lineTo(k * 32 + 64, 0); g.fill(); }
}, repeat);

function lollipops(parent, spots) {
  const size = (t) => (t.inside ? 1.2 : 2) + t.shade * 1.6;
  instances(parent, new THREE.CylinderGeometry(0.11, 0.11, 1, 8), std("#fdf6ee", 0.6), spots.map((t) => ({ ...t, y: size(t) * 1.1, sx: 1.4, sy: size(t) * 2.2, sz: 1.4 })));
  const disc = new THREE.CylinderGeometry(1, 1, 0.34, 28).rotateX(Math.PI / 2);
  instances(parent, disc, std("#ffffff", 0.25, { map: swirl() }), spots.map((t, i) => ({ ...t, y: size(t) * 2.6, sx: size(t), color: SWEETS[i % SWEETS.length] })));
}

function cottonCandy(parent, spots) {
  const size = (t) => (t.inside ? 1.2 : 2.1) + t.shade * 1.4;
  instances(parent, new THREE.ConeGeometry(0.34, 1.7, 10).rotateX(Math.PI), std("#f3d9a4", 0.8), spots.map((t) => ({ ...t, y: size(t) * 0.85, sx: size(t) })));
  const fluff = std("#ffffff", 1, { flatShading: true });
  const puffs = [[0, 2.15, 0, 0.9], [0.55, 1.8, 0.2, 0.6], [-0.55, 1.85, -0.15, 0.62], [0.1, 2.75, -0.1, 0.55], [-0.1, 1.75, 0.55, 0.55]];
  const items = spots.flatMap((t, i) => puffs.map(([x, y, z, r]) => ({ x: t.x + x * size(t), y: y * size(t), z: t.z + z * size(t), sx: r * size(t), turn: t.turn, color: i % 2 ? "#ffa8cf" : "#a9dcff" })));
  instances(parent, new THREE.IcosahedronGeometry(1, 1), fluff, items);
}

function candyCanes(parent) {
  const paint = std("#ffffff", 0.3, { map: stripes("#e5233d", [1, 6]) });
  const hook = std("#ffffff", 0.3, { map: stripes("#e5233d", [6, 1]) });
  const stick = new THREE.CylinderGeometry(0.22, 0.22, 4, 10);
  const curl = new THREE.TorusGeometry(0.7, 0.22, 10, 20, Math.PI);
  const feet = Array.from({ length: 70 }, (_, k) => trackXZ((k + 0.5) * (LOOP / 70), -5.4));
  instances(parent, stick, paint, feet.map((p) => ({ x: p.x, y: 2, z: p.z })));
  instances(parent, curl, hook, feet.map((p) => ({ x: p.x + 0.7, y: 4, z: p.z })));
}

// torta de tres pisos con velas encendidas
function cake(parent, x, z) {
  const g = new THREE.Group();
  const tiers = [[14, 6, 3, "#ffd9e6", "#ff5c93"], [10, 5.5, 8.75, "#fff0c2", "#8a4b2a"], [6, 5, 14, "#d9f4ff", "#ff5c93"]];
  for (const [r, h, y, sponge, icing] of tiers) {
    add(g, new THREE.CylinderGeometry(r, r, h, 36), std(sponge, 0.7), 0, y, 0, true);
    add(g, new THREE.CylinderGeometry(r + 0.35, r + 0.35, 1, 36), std(icing, 0.35), 0, y + h / 2, 0, true);
    // gotas de glaseado chorreando
    const drips = Array.from({ length: Math.round(r * 2.6) }, (_, i, list) => {
      const a = (i / Math.round(r * 2.6)) * TAU, long = 0.7 + ((i * 7) % 5) * 0.45;
      return { x: Math.cos(a) * (r + 0.1), y: y + h / 2 - long / 2, z: Math.sin(a) * (r + 0.1), sx: 0.5, sy: long / 2 + 0.3, sz: 0.5 };
    });
    instances(g, new THREE.SphereGeometry(1, 10, 8), std(icing, 0.35), drips);
  }
  const flames = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU, px = Math.cos(a) * 4, pz = Math.sin(a) * 4;
    add(g, new THREE.CylinderGeometry(0.3, 0.3, 3, 8), std(SWEETS[i % SWEETS.length], 0.5), px, 18.4, pz);
    flames.push(add(g, new THREE.ConeGeometry(0.42, 1.2, 8), glow("#ffb52e", 3), px, 20.5, pz));
  }
  add(g, new THREE.SphereGeometry(2.1, 20, 16), std("#d7143a", 0.15, { metalness: 0.2 }), 0, 18.4, 0, true);
  add(g, new THREE.TorusGeometry(2.2, 0.16, 6, 20, 1.6), std("#3f7a32"), 1.9, 20.3, 0).rotation.z = 1.3;
  g.position.set(x, 0, z);
  parent.add(g);
  return (time) => flames.forEach((f, i) => f.scale.set(1, 1 + 0.25 * Math.sin(time * 11 + i * 2.3), 1));
}

// donas gigantes que flotan y giran
function donut(parent, x, y, z, size, icing) {
  const g = new THREE.Group();
  add(g, new THREE.TorusGeometry(1, 0.45, 16, 32), std("#e0a458", 0.6, { fog: false }), 0, 0, 0);
  add(g, new THREE.TorusGeometry(1, 0.4, 16, 32), std(icing, 0.3, { fog: false }), 0, 0, 0.14);
  const chip = new THREE.CapsuleGeometry(0.03, 0.12, 3, 6);
  const rnd = mulberry32(Math.round(x));
  for (let i = 0; i < 60; i++) {
    const a = rnd() * TAU, r = 0.78 + rnd() * 0.44;
    add(g, chip, std(SWEETS[i % SWEETS.length], 0.5, { fog: false }), Math.cos(a) * r, Math.sin(a) * r, 0.53).rotation.z = rnd() * TAU;
  }
  g.scale.setScalar(size);
  g.position.set(x, y, z);
  parent.add(g);
  return (time) => { g.position.y = y + Math.sin(time * 0.6 + x) * 4; g.rotation.y = Math.sin(time * 0.35 + z) * 0.6; g.rotation.z = time * 0.12; };
}

export default {
  key: "candy",
  label: "Dulcelandia",
  icon: "🍭",
  surface: "Caramelo",
  outfit: "candy",
  weather: "Lluvia de chispitas",
  rainLine: "¡Llueven chispitas de colores! Los veterinarios advierten sobre el azúcar.",
  welcome: "Bienvenidos a Dulcelandia. Prohibido lamer la pista.",
  turf: { base: "#5cc794", stripe: "#6fd4a3", specks: ["#ff6fa5", "#ffd23f", "#4cc9f0", "#ffffff"] },
  ground: { base: "#f08cb8", specks: ["#ffd9ea", "#e2609a", "#ffd76a"] },
  wear: "#e8b06a",
  clods: SWEETS,
  rail: "#ff5c93",
  hedge: "#7a4526",
  roof: "#d63d7a",
  rainTint: "#e4cfe0",
  vista: { ...CAKE, y: 12 },
  hours: {
    day: { sky: ["#8fd0ff", "#ffd1ec", "#fff1c9"], fog: "#ffe3ee", hemi: ["#fff0fa", "#c98aa8", 1.0], sun: ["#fff6e0", 1.8] },
    dusk: { sky: ["#4b2d7f", "#ff7fb0", "#ffd08a"], fog: "#f0a8b8", hemi: ["#ffc4ee", "#6a3f6e", 0.9], sun: ["#ff9a78", 2.2] },
    night: { sky: ["#140a35", "#3a1a63", "#8a3a86"], fog: "#3d2260", hemi: ["#b79cff", "#3a1d4a", 0.8], sun: ["#e8d8ff", 1.7] },
  },
  build(group) {
    buildLake(group, std("#d9a15c", 0.8), std("#5a2d14", 0.12, { metalness: 0.25 }));
    const mountains = buildMountains(group, [
      { radius: 1500, depth: 420, height: 440, snowLine: 0.42, low: "#b86a9a", rock: "#e58ab4", snow: "#fff6ea" },
      { radius: 1120, depth: 260, height: 180, snowLine: 0.55, low: "#6b3a22", rock: "#8d5232", snow: "#ffdbe8" },
    ]);
    const clear = (t) => Math.hypot(t.x - CAKE.x, t.z - CAKE.z) > 24;
    const spots = scatter(mulberry32(77), 430).filter(clear);
    lollipops(group, spots.filter((_, i) => i % 2 === 0));
    cottonCandy(group, spots.filter((_, i) => i % 2 === 1));
    candyCanes(group);
    // gomitas sembradas cerca de la pista
    const rnd = mulberry32(5);
    const drops = scatter(rnd, 380, { insideShare: 0.35, near: 3, reach: 30 }).filter((t) => clear(t) && (t.inside || t.off > RAIL_OUT + 3));
    const dome = new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, Math.PI / 2);
    instances(group, dome, std("#ffffff", 0.2), drops.map((t, i) => ({ ...t, sx: 0.35 + t.shade * 0.8, sy: 0.45 + t.shade * 1.1, sz: 0.35 + t.shade * 0.8, color: SWEETS[i % SWEETS.length] })));
    const shower = new THREE.Group();
    group.add(shower);
    const sprinkles = SWEETS.map((color) => ambient(shower, { count: 260, color, size: 0.3, velocity: [0.3, -5, 0.2], sway: 0.6 }));
    const animate = all(
      cake(group, CAKE.x, CAKE.z),
      donut(group, CENTER.x - 250, 70, -520, 19, "#ff6fb5"),
      donut(group, CENTER.x + 40, 100, -680, 24, "#7a3f1f"),
      donut(group, CENTER.x + 260, 58, -460, 14, "#6fd8ff"),
    );
    return {
      tint: (hourTint) => mountains.color.set(hourTint),
      update: (time, dt, focus, storm) => {
        animate(time);
        shower.visible = !!storm;
        if (storm) for (const fall of sprinkles) fall(time, dt, focus);
      },
    };
  },
};
