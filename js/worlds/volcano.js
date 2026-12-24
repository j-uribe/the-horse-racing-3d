import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { buildMountains, scatter, instances } from "../scenery.js";
import { std, glow, add, buildLake, canvasTexture, ambient, all } from "./common.js";
import { mulberry32 } from "../rng.js";
import { CENTER } from "../track.js";

const TAU = Math.PI * 2;
const HEIGHT = 108, BASE = 330, CRATER = 46;
const AT = { x: CENTER.x - 60, z: CENTER.z - 1080 };
const unlit = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, fog: false, ...extra });

// el cono, con grietas de lava que bajan desde el cráter
function cone(parent) {
  const geometry = new THREE.CylinderGeometry(CRATER, BASE, HEIGHT, 72, 18, true);
  const p = geometry.attributes.position, colors = [];
  const rnd = mulberry32(61);
  const streams = Array.from({ length: 9 }, () => ({ a: rnd() * TAU, w: 0.02 + rnd() * 0.035, reach: 0.35 + rnd() * 0.65, ph: rnd() * TAU }));
  const rock = new THREE.Color("#241a1a"), high = new THREE.Color("#4a2c26"), lava = new THREE.Color("#ff5a14"), hot = new THREE.Color("#ffc23a");
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const down = 0.5 - p.getY(i) / HEIGHT; // 0 en el cráter, 1 en la base
    const angle = Math.atan2(p.getZ(i), p.getX(i));
    c.copy(high).lerp(rock, down);
    for (const s of streams) {
      const d = Math.abs(Math.atan2(Math.sin(angle - s.a - Math.sin(down * 9 + s.ph) * 0.09), Math.cos(angle - s.a - Math.sin(down * 9 + s.ph) * 0.09)));
      if (d < s.w * (1 + down) && down < s.reach) c.copy(hot).lerp(lava, down / s.reach);
    }
    if (down < 0.03) c.copy(hot);
    colors.push(c.r, c.g, c.b);
    const rough = 1 + Math.sin(angle * 11 + down * 7) * 0.035 + Math.sin(angle * 29) * 0.015;
    p.setX(i, p.getX(i) * rough); p.setZ(i, p.getZ(i) * rough);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  add(parent, geometry, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), AT.x, HEIGHT / 2 - 4, AT.z);
  add(parent, new THREE.CircleGeometry(CRATER, 48).rotateX(-Math.PI / 2), unlit("#ffd24a"), AT.x, HEIGHT - 8, AT.z);
}

// columna de humo y bombas de lava que salen del cráter a ratos
function eruption(parent) {
  const puff = canvasTexture(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62);
    gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  const smoke = Array.from({ length: 26 }, (_, i) => {
    const material = new THREE.SpriteMaterial({ map: puff, color: "#3a2a2c", transparent: true, depthWrite: false, fog: false });
    const sprite = new THREE.Sprite(material);
    parent.add(sprite);
    return { sprite, material, offset: i / 26 };
  });
  const rnd = mulberry32(77);
  const bombGeometry = new THREE.IcosahedronGeometry(1, 0), bombMaterial = unlit("#ffb02e");
  const bombs = Array.from({ length: 70 }, () => {
    const mesh = add(parent, bombGeometry, bombMaterial);
    return { mesh, a: rnd() * TAU, out: 12 + rnd() * 62, up: 55 + rnd() * 70, delay: rnd() * 2.6, size: 1.6 + rnd() * 3.4 };
  });
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: "#ff6a1e", transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  flash.position.set(AT.x, HEIGHT + 6, AT.z);
  parent.add(flash);
  return (time) => {
    const u = (time + 6) % 11; // cada 11 s, un estallido
    const burst = Math.max(0, 1 - u / 3.5);
    flash.scale.setScalar(110 + burst * 200 + Math.sin(time * 9) * 8);
    for (const s of smoke) {
      const k = (time * 0.045 + s.offset) % 1;
      s.sprite.position.set(AT.x + k * k * 230 + Math.sin(s.offset * 40) * 26 * k, HEIGHT + k * 130, AT.z);
      s.sprite.scale.setScalar(50 + k * 150);
      s.material.opacity = Math.min(1, k * 6) * (1 - k) * 0.9;
    }
    for (const b of bombs) {
      const t = u - b.delay * 0.5, y = HEIGHT + b.up * t - 27 * t * t;
      b.mesh.visible = t > 0 && y > HEIGHT * 0.3;
      if (!b.mesh.visible) continue;
      b.mesh.position.set(AT.x + Math.cos(b.a) * b.out * t, y, AT.z + Math.sin(b.a) * b.out * t * 0.5);
      b.mesh.scale.setScalar(b.size);
    }
  };
}

export default {
  key: "volcano",
  label: "Volcán",
  icon: "🌋",
  glow: 0.45,
  surface: "Ceniza",
  outfit: "fire",
  // la apertura parte mirando el cráter
  vista: { x: AT.x, y: 70, z: AT.z },
  weather: "Lluvia de ceniza",
  rainLine: "¡Cae ceniza del cielo! La pista se pone difícil.",
  welcome: "Transmitimos, con casco, desde las faldas de un volcán en erupción.",
  turf: { base: "#6a5850", stripe: "#776359", specks: ["rgba(0,0,0,.35)", "rgba(255,120,40,.28)"] },
  ground: { base: "#43342f", specks: ["rgba(0,0,0,.45)", "rgba(255,110,30,.22)"] },
  wear: "#1c1514",
  clods: ["#ff7a1e", "#2a2220", "#5a4a44"],
  roof: "#3a1512",
  rail: "#e8d8c8",
  hedge: "#2b1f1d",
  concrete: "#8d7a72",
  noClouds: true,
  rainTint: "#9a9490",
  rainSky: ["#1c1718", "#4a3c3a", "#7a615a"],
  rainFog: "#544542",
  fogRange: [220, 1900],
  hours: {
    day: { sky: ["#3a2436", "#a84a3a", "#ffac62"], fog: "#b86a4e", hemi: ["#ffe6d6", "#7a4a3a", 2], sun: ["#ffe0bd", 3.1] },
    dusk: { sky: ["#1c0e24", "#742636", "#f2742e"], fog: "#86362c", hemi: ["#ffcdb4", "#5c2e2c", 1.7], sun: ["#ffa060", 2.8] },
    night: { sky: ["#07030e", "#22101c", "#6a1e14"], fog: "#2a1012", hemi: ["#d0a0b0", "#4a2420", 1.55], sun: ["#ffc8b0", 2.3], stars: true },
  },
  build(group) {
    buildLake(group, std("#1a1212", 1), glow("#ff5410", 1.5));
    buildMountains(group, [
      { radius: 1650, depth: 420, height: 130, snowLine: 2, low: "#2a1c20", rock: "#4a3236", snow: "#ffffff" },
      { radius: 1150, depth: 230, height: 55, snowLine: 2, low: "#241a1c", rock: "#3a2a2c", snow: "#ffffff" },
    ]);
    cone(group);
    // basalto y piedras todavía al rojo
    instances(group, new THREE.IcosahedronGeometry(1, 0), std("#2c2425", 1, { flatShading: true }),
      scatter(mulberry32(62), 420).map((t) => { const s = 0.3 + t.shade * t.shade * 2.6; return { ...t, y: s * 0.3, sx: s, sy: s * 0.75 }; }));
    instances(group, new THREE.IcosahedronGeometry(1, 0), glow("#ff4a0c", 1.3),
      scatter(mulberry32(63), 90, { insideShare: 0.3 }).map((t) => { const s = 0.18 + t.shade * 0.45; return { ...t, y: s * 0.3, sx: s, sy: s * 0.6 }; }), false);
    // troncos quemados
    instances(group, new THREE.CylinderGeometry(0.07, 0.24, 5, 5).translate(0, 2.5, 0), std("#1a1414", 1),
      scatter(mulberry32(64), 130).map((t) => ({ ...t, sx: 0.8 + t.shade, sy: 0.6 + t.shade * 0.9 })));
    const embers = ambient(group, { count: 320, color: "#ff8a2a", size: 0.17, velocity: [0.7, 1.5, 0.2], sway: 0.9, height: 16, additive: true });
    const ash = ambient(group, { count: 700, color: "#b9b2ae", size: 0.2, velocity: [-1.2, -2.6, 0.3], sway: 0.7, height: 18, opacity: 0.8 });
    const ashPoints = group.children[group.children.length - 1];
    return {
      update: all(
        eruption(group),
        (time, dt, focus, storm) => {
          embers(time, dt, focus);
          ashPoints.visible = storm;
          if (storm) ash(time, dt, focus);
        },
      ),
    };
  },
};
