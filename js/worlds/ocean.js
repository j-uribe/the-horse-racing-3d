import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { buildMountains, scatter, instances } from "../scenery.js";
import { std, glow, add, buildLake, ambient, all } from "./common.js";
import { mulberry32 } from "../rng.js";
import { CENTER, RAIL_OUT } from "../track.js";

const TAU = Math.PI * 2;

// coral ramificado
function branchCoral() {
  const pos = [], nrm = [];
  const branches = [[0, 0, 2.2], [0.75, 0.4, 1.5], [-0.7, 1.9, 1.7], [0.6, 3.5, 1.3], [-0.55, 4.9, 1.1]];
  for (const [lean, turn, len] of branches) {
    const g = new THREE.CapsuleGeometry(0.17, len, 3, 7).translate(0, len / 2, 0).rotateZ(lean).rotateY(turn).toNonIndexed();
    pos.push(...g.attributes.position.array); nrm.push(...g.attributes.normal.array);
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  merged.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  return merged;
}

function fishGeometry() {
  const body = new THREE.SphereGeometry(1, 10, 8).scale(1.3, 0.7, 0.35).toNonIndexed();
  const tail = new THREE.ConeGeometry(0.65, 1, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.2).translate(-1.6, 0, 0).toNonIndexed();
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([...body.attributes.position.array, ...tail.attributes.position.array], 3));
  g.computeVertexNormals();
  return g;
}

// cardumen que nada en círculos
function school(parent, rnd, { count, color, center, radius, height, speed, size }) {
  const mesh = new THREE.InstancedMesh(fishGeometry(), std(color, 0.35, { metalness: 0.3 }), count);
  mesh.frustumCulled = false;
  parent.add(mesh);
  const fish = Array.from({ length: count }, () => ({ a: rnd() * 0.9, r: (rnd() - 0.5) * 9, y: (rnd() - 0.5) * 6, ph: rnd() * TAU }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(size, size, size), P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  return (time) => {
    fish.forEach((f, i) => {
      const a = f.a + time * speed;
      const r = radius + f.r;
      P.set(center.x + Math.cos(a) * r, height + f.y + Math.sin(time * 2 + f.ph) * 0.5, center.z + Math.sin(a) * r * 0.5);
      Q.setFromAxisAngle(UP, Math.atan2(-Math.cos(a) * 0.5, -Math.sin(a)) + Math.sin(time * 9 + f.ph) * 0.15);
      mesh.setMatrixAt(i, M.compose(P, Q, S));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}

function whale(parent) {
  const g = new THREE.Group();
  const skin = std("#35597a", 0.7, { fog: false }), belly = std("#c4d8e4", 0.8, { fog: false });
  add(g, new THREE.SphereGeometry(1, 24, 16), skin).scale.set(17, 6, 6.5);
  add(g, new THREE.SphereGeometry(1, 24, 16), belly, 2.5, -1.4, 0).scale.set(13, 4.8, 6);
  const tail = new THREE.Group(); tail.position.x = -15;
  add(tail, new THREE.ConeGeometry(2.6, 11, 10), skin, -4.5, 0, 0).rotation.z = Math.PI / 2;
  add(tail, new THREE.BoxGeometry(3.5, 0.5, 13), skin, -10.5, 0, 0);
  g.add(tail);
  for (const s of [-1, 1]) {
    add(g, new THREE.BoxGeometry(4, 0.4, 7), skin, 3, -3, s * 7).rotation.x = s * 0.4;
    add(g, new THREE.SphereGeometry(0.55, 8, 6), std("#06121c", 0.3, { fog: false }), 11.5, 0.2, s * 4.7);
  }
  parent.add(g);
  return (time) => {
    const u = ((time + 14) % 40) / 40;
    g.position.set(-540 + 800 * u, 20 + Math.sin(time * 0.7) * 3, -170);
    tail.rotation.z = Math.sin(time * 1.6) * 0.22;
  };
}

function jellyfish(parent, rnd, count) {
  const list = Array.from({ length: count }, (_, i) => {
    const g = new THREE.Group();
    const color = ["#ff7ad9", "#8ad8ff", "#c79bff"][i % 3];
    const jelly = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6, transparent: true, opacity: 0.55 });
    add(g, new THREE.SphereGeometry(2, 16, 10, 0, TAU, 0, Math.PI / 2), jelly);
    for (let k = 0; k < 6; k++) add(g, new THREE.CylinderGeometry(0.09, 0.03, 4, 4), jelly, Math.cos(k) * 1.1, -2, Math.sin(k) * 1.1);
    parent.add(g);
    return { g, x: CENTER.x - 240 + rnd() * 480, z: CENTER.z - 60 + rnd() * 120, y: 9 + rnd() * 14, ph: rnd() * TAU };
  });
  return (time) => list.forEach((j) => {
    const pulse = Math.sin(time * 2 + j.ph);
    j.g.position.set(j.x + Math.sin(time * 0.2 + j.ph) * 8, j.y + pulse * 1.2, j.z);
    j.g.scale.set(1 - pulse * 0.12, 1 + pulse * 0.15, 1 - pulse * 0.12);
  });
}

export default {
  key: "ocean",
  label: "Fondo del mar",
  icon: "🐙",
  glow: 0.3,
  surface: "Arena marina",
  outfit: "scuba",
  weather: "Corriente fuerte",
  rainLine: "¡Ojo con la corriente submarina, viene fortísima!",
  welcome: "Glu, glu… bienvenidos a las carreras en el fondo del mar.",
  bounce: 0.2,
  turf: { base: "#c9b98a", stripe: "#d6c798", specks: ["rgba(120,100,60,.3)", "rgba(255,250,220,.4)"] },
  ground: { base: "#8f9c80", specks: ["rgba(50,80,70,.3)", "rgba(230,230,190,.3)"] },
  wear: "#7c7350",
  clods: ["#d6c798", "#a99a6a"],
  roof: "#125e6e",
  rail: "#ff9a7a",
  hedge: "#2b7a5c",
  concrete: "#d9cfc0",
  noClouds: true,
  fogRange: [60, 620],
  rainTint: "#7fa9a2",
  rainSky: ["#06222b", "#0e3d47", "#1d5a5c"],
  rainFog: "#1d565a",
  hours: {
    day: { sky: ["#8fe6f0", "#1b8fb0", "#0a4766"], fog: "#1a7a9a", hemi: ["#bdf6ff", "#1c4a5a", 1.2], sun: ["#d8fbff", 2.2] },
    dusk: { sky: ["#ffc9a0", "#3b6c9a", "#12305a"], fog: "#2e5c86", hemi: ["#ffd9c4", "#1c2c5a", 1.0], sun: ["#ffc49a", 2.0], lamps: 0.5 },
    night: { sky: ["#0d3050", "#06182c", "#020a16"], fog: "#07203a", hemi: ["#6fb8ff", "#04101e", 0.7], sun: ["#9fd8ff", 1.4] },
  },
  build(group) {
    buildLake(group, std("#e3d5a6", 1), std("#04243a", 0.05, { metalness: 0.4 }));
    const mountains = buildMountains(group, [{ radius: 470, depth: 130, height: 90, snowLine: 2, low: "#14546a", rock: "#1f6b78", snow: "#ffffff" }]);
    mountains.fog = true;
    const rnd = mulberry32(71);
    const corals = ["#ff5d73", "#ff9a3c", "#ffd23f", "#b66bff", "#ff6fb5", "#3fd1c0"];
    const shapes = [
      new THREE.ConeGeometry(0.7, 2.4, 5).translate(0, 1.1, 0),
      branchCoral(),
      new THREE.IcosahedronGeometry(1, 1).scale(1, 0.75, 1).translate(0, 0.5, 0),
    ];
    const coralMat = std("#ffffff", 0.7, { flatShading: true });
    shapes.forEach((shape, k) => instances(group, shape, coralMat,
      scatter(mulberry32(72 + k), 190, { insideShare: 0.22, near: 26, reach: 110 })
        .map((t) => ({ ...t, sx: 0.6 + t.shade * (t.inside ? 1 : 2.4), color: corals[Math.floor(t.shade * 31 + k) % corals.length] }))));
    // algas que se mecen
    const weeds = scatter(mulberry32(77), 260, { insideShare: 0.12, near: 28, reach: 100 });
    const weedMat = std("#2f9a5a", 0.8);
    const strands = instances(group, new THREE.ConeGeometry(0.22, 1, 5).translate(0, 0.5, 0), weedMat, weeds.map((t) => ({ ...t, sx: 1, sy: 2 + t.shade * 5 })), false);
    // tesoro en el fondo
    const chest = { x: CENTER.x + 96, z: CENTER.z + 10 };
    add(group, new THREE.BoxGeometry(7, 3.5, 4.5), std("#6b4324", 0.8), chest.x, 1.7, chest.z, true);
    const lid = add(group, new THREE.CylinderGeometry(2.25, 2.25, 7, 16, 1, false, 0, Math.PI), std("#7d5230", 0.8), chest.x, 4.6, chest.z - 2.2, true);
    lid.rotation.set(-0.9, 0, Math.PI / 2);
    instances(group, new THREE.CylinderGeometry(0.45, 0.45, 0.12, 10), std("#ffd23f", 0.25, { metalness: 0.8, emissive: "#6a4a00" }),
      Array.from({ length: 260 }, () => { const a = rnd() * TAU, r = rnd() * rnd() * 8; return { x: chest.x + Math.cos(a) * r, y: 3.6 * Math.max(0.03, 1 - r / 4), z: chest.z + Math.sin(a) * r, turn: rnd() * TAU }; }), false);
    const inner = { x: CENTER.x, z: CENTER.z };
    const swim = all(
      school(group, rnd, { count: 70, color: "#ffb13b", center: inner, radius: 150, height: 9, speed: 0.12, size: 0.8 }),
      school(group, rnd, { count: 90, color: "#5fd4ff", center: { x: CENTER.x + 40, z: CENTER.z }, radius: 90, height: 15, speed: -0.17, size: 0.6 }),
      school(group, rnd, { count: 40, color: "#ff5d8f", center: { x: CENTER.x - 120, z: CENTER.z + 40 }, radius: 110, height: 6, speed: 0.2, size: 0.9 }),
      whale(group),
      jellyfish(group, rnd, 14),
    );
    const bubbles = ambient(group, { count: 500, color: "#e8fbff", size: 0.2, velocity: [-0.3, 1.8, 0], sway: 0.9, height: 16, opacity: 0.6 });
    // rayos de luz desde la superficie
    const beam = new THREE.MeshBasicMaterial({ color: "#bff6ff", transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const rays = Array.from({ length: 16 }, (_, i) => {
      const m = add(group, new THREE.CylinderGeometry(1.5, 7, 90, 8, 1, true), beam, CENTER.x - 260 + i * 36, 40, CENTER.z - 10 + ((i * 37) % 70) - 35);
      m.rotation.z = 0.25;
      return m;
    });
    return {
      tint: () => {},
      update: (time, dt, focus, storm) => {
        swim(time);
        bubbles(time, dt, focus, storm ? 3 : 1);
        rays.forEach((r, i) => (r.rotation.z = 0.25 + Math.sin(time * 0.4 + i) * 0.06));
        strands.position.x = Math.sin(time * 1.2) * 0.12;
      },
    };
  },
};
