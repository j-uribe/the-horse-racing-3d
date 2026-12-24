import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { scatter, instances } from "../scenery.js";
import { std, glow, add, buildLake, canvasTexture, ambient } from "./common.js";
import { mulberry32 } from "../rng.js";
import { CENTER } from "../track.js";

const TAU = Math.PI * 2;

function palmGeometry() {
  const parts = [new THREE.CylinderGeometry(0.12, 0.25, 6, 6).translate(0, 3, 0)];
  for (let i = 0; i < 7; i++) {
    parts.push(new THREE.ConeGeometry(0.4, 3.4, 4).rotateZ(-Math.PI / 2 - 0.35).translate(1.55, 5.75, 0).rotateY((i * TAU) / 7));
  }
  const pos = [], nrm = [];
  for (const g of parts) {
    const flat = g.toNonIndexed();
    pos.push(...flat.attributes.position.array); nrm.push(...flat.attributes.normal.array);
    g.dispose(); flat.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  merged.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  return merged;
}

// sol retro con cortes horizontales
function retroSun() {
  return canvasTexture(512, 512, (g, w) => {
    const gr = g.createLinearGradient(0, 0, 0, w);
    gr.addColorStop(0, "#fff36b"); gr.addColorStop(0.5, "#ff7a45"); gr.addColorStop(1, "#ff2a9d");
    g.fillStyle = gr; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 2, 0, TAU); g.fill();
    g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 8; i++) g.fillRect(0, w * 0.52 + i * i * 3.4 + i * 14, w, 4 + i * 2.6);
  });
}

// cordillera de alambre luminoso
function wireRange(parent, rnd, radius, height, color) {
  const geo = new THREE.PlaneGeometry(TAU, 1, 150, 3);
  const p = geo.attributes.position;
  const phase = [rnd() * TAU, rnd() * TAU, rnd() * TAU];
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) + Math.PI, u = p.getY(i) + 0.5;
    const ridge = 0.55 + 0.25 * Math.sin(a * 5 + phase[0]) + 0.18 * Math.sin(a * 13 + phase[1]) + 0.12 * Math.sin(a * 31 + phase[2]) + (rnd() - 0.5) * 0.25;
    const r = radius + u * 160;
    p.setXYZ(i, CENTER.x + Math.cos(a) * r, u * height * Math.max(0.15, ridge) - 3, CENTER.z - Math.sin(a) * r);
  }
  geo.computeVertexNormals();
  add(parent, geo, new THREE.MeshBasicMaterial({ color: "#12031f", side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  add(parent, geo, new THREE.MeshBasicMaterial({ color, wireframe: true, fog: false }));
}

export default {
  key: "neon",
  label: "Neón 1986",
  icon: "🌆",
  glow: 0.75,
  surface: "Asfalto neón",
  outfit: "neon",
  weather: "Lluvia ácida",
  welcome: "Año 1986. La grilla está encendida.",
  turf: { base: "#150a2e", stripe: "#1c0e3a", specks: ["rgba(255,255,255,.08)"], grid: "#20e3ff", glow: 0.55 },
  ground: { base: "#0c0420", specks: ["rgba(255,255,255,.06)"], grid: "#ff2a9d", glow: 0.8 },
  wear: "#3a1d6e",
  clods: ["#20e3ff", "#ff2a9d", "#fff36b"],
  roof: "#2a0d52",
  rail: "#ff4fc0",
  railGlow: 1.4,
  hedge: "#2b1155",
  concrete: "#3b2a66",
  stars: true,
  fogRange: [300, 2400],
  hours: {
    day: { sky: ["#14062e", "#5a1670", "#ff5d8f"], rainSky: ["#06140f", "#0f3a30", "#3a8c5c"], fog: "#3a1157", rainFog: "#12402f", hemi: ["#b98cff", "#5a3a8a", 2.0], sun: ["#ff9ad5", 1.9], lamps: 0.8 },
    dusk: { sky: ["#0a0322", "#3b0f66", "#e0408a"], rainSky: ["#040e0b", "#0b2c24", "#2a6c46"], fog: "#2a0c48", rainFog: "#0e3226", hemi: ["#a878ff", "#4a2a7a", 1.85], sun: ["#ff6fc0", 1.8], lamps: 1 },
    night: { sky: ["#02000a", "#0d0428", "#2a0a52"], rainSky: ["#010604", "#051a14", "#123a28"], fog: "#14062e", rainFog: "#06211a", hemi: ["#7f6bff", "#35206a", 1.7], sun: ["#8fd8ff", 1.5], stars: true },
  },
  build(group) {
    buildLake(group, glow("#20e3ff", 1), std("#0a0320", 0.05, { metalness: 0.9 }));
    const rnd = mulberry32(86);
    wireRange(group, rnd, 1700, 210, "#ff2a9d");
    wireRange(group, rnd, 1000, 75, "#20e3ff");
    const sun = add(group, new THREE.PlaneGeometry(520, 520), new THREE.MeshBasicMaterial({ map: retroSun(), transparent: true, fog: false, depthWrite: false }), CENTER.x, 130, CENTER.z - 1600);
    const palms = scatter(mulberry32(87), 220, { insideShare: 0.16 }).map((t) => ({ ...t, sx: (t.inside ? 0.9 : 1.3) + t.shade * 0.6 }));
    instances(group, palmGeometry(), glow("#19c2a8", 0.55), palms, false);
    // pilares y aros de luz
    const posts = scatter(mulberry32(88), 90, { insideShare: 0.3, near: 30, reach: 90 });
    const tones = ["#20e3ff", "#ff2a9d", "#fff36b"];
    tones.forEach((tone, k) => instances(group, new THREE.CylinderGeometry(0.18, 0.18, 1, 6), glow(tone, 2),
      posts.filter((_, i) => i % 3 === k).map((t) => ({ ...t, y: 3 + t.shade * 5, sx: 1, sy: 6 + t.shade * 10, sz: 1 })), false));
    const shapes = [new THREE.TorusGeometry(5, 0.3, 8, 36), new THREE.OctahedronGeometry(5), new THREE.TetrahedronGeometry(6)];
    const floaters = Array.from({ length: 9 }, (_, i) => {
      const m = add(group, shapes[i % 3], new THREE.MeshBasicMaterial({ color: tones[i % 3], wireframe: i % 3 > 0 }), CENTER.x - 220 + i * 55, 24 + (i % 4) * 7, CENTER.z - 40 - (i % 3) * 30);
      return m;
    });
    const sparks = ambient(group, { count: 420, color: "#ff8ade", size: 0.2, velocity: [-0.5, 1.2, 0], sway: 0.5, height: 14, additive: true });
    const acid = ambient(group, { count: 900, color: "#6bffb0", size: 0.2, velocity: [-3, -18, 0], additive: true });
    const acidPoints = group.children[group.children.length - 1];
    return {
      update: (time, dt, focus, storm) => {
        floaters.forEach((m, i) => { m.rotation.set(time * 0.4 + i, time * 0.7, 0); m.position.y = 24 + (i % 4) * 7 + Math.sin(time + i) * 3; });
        sun.scale.setScalar(1 + Math.sin(time * 1.5) * 0.015);
        sparks(time, dt, focus);
        acidPoints.visible = storm;
        if (storm) acid(time, dt, focus);
      },
    };
  },
};
