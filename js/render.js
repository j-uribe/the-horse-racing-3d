// Escena 3D de la carrera (Three.js) sobre un óvalo. Misma interfaz que la escena
// 2D original: reset(race), updateCamera(...), updateParticles(...), draw(t, opts), resize().
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { Glow } from "./glow.js";
import { LOOKS } from "./looks.js";
import { faceImage } from "./faces.js";
import { COURSE, warp } from "./obstacles.js";
import { REX, buildRex, poseRex } from "./rex.js";
import { createDrones } from "./drones.js";
import { createPeek } from "./peek.js";
import { buildCourse, onPath, alignTo } from "./course.js";
import { createRainbow } from "./rainbow.js";
import { accessorize } from "./accessories.js";
import { Fans } from "./fans.js";
import { buildHorse, poseHorse, disposeHorse, NOSE } from "./horse3d.js";
import { DISTANCE, posAt, speedAt } from "./race.js";
import { R, LOOP, CENTER, LANE, laneOffset, RAIL_OUT, railFrame, trackXZ, headingAngle } from "./track.js";
import { planLanes } from "./lanes.js";
import { resolveHour, resolveWorld, resolveMounts, resolveAccessories } from "./share.js";
import { MOUNTS } from "./mounts.js";
import { buildFlags } from "./scenery.js";
import { WORLDS } from "./worlds/index.js";
import { speckle } from "./worlds/common.js";
import { dress } from "./outfits.js";
import { Antics } from "./antics.js";
import { directorShot } from "./director.js";
import { BigScreen, Fireworks } from "./spectacle.js";
import { renderPhotoFinish, renderPortrait } from "./photofinish.js";
import { smooth } from "./math.js";
import { canvasTexture } from "./canvas-texture.js";
import { mergeRigid, mergeScenery, namedParts, disposeMerged } from "./merge.js";

const TAU = Math.PI * 2;
const lerpK = (k, dt) => 1 - Math.exp(-k * dt);
const V3 = THREE.Vector3;
const FOV = 28;
const MAX_PARTICLES = 700;
const STAND_S0 = DISTANCE - 220, STAND_S1 = DISTANCE + 45;
const STAND_Z0 = RAIL_OUT + 28;
const PODIUM_S = DISTANCE + 14, PODIUM_OFF = -32;
const SHOW_S = DISTANCE - 70, SHOW_OFF = -16; // tarima de la presentación

export const HOURS = {
  day: {
    label: "Tarde", sky: ["#5f8fc4", "#b9d1e3", "#e9e2cf"], rainSky: ["#47515b", "#8a949a", "#a3aaa9"],
    fog: "#e2e0d2", rainFog: "#9aa3a8", hemi: ["#dfe9f2", "#4c5b2c", 1.15], sun: ["#fff1d8", 2.6],
    dir: [0.45, 0.75, 0.5], tint: "#ffffff", cloud: "#ffffff", lamps: 0, stars: false,
  },
  dusk: {
    label: "Atardecer", sky: ["#2b3768", "#c47a7c", "#ffc58f"], rainSky: ["#363546", "#776a6e", "#9a8a84"],
    fog: "#d8a487", rainFog: "#8d8282", hemi: ["#ffd2a8", "#3b3550", 0.85], sun: ["#ffad66", 2.5],
    dir: [-0.86, 0.2, 0.47], tint: "#ffb79c", cloud: "#ffb59a", lamps: 0.45, stars: false,
  },
  night: {
    label: "Noche", sky: ["#02050d", "#0a1530", "#1d2b46"], rainSky: ["#020409", "#0a0f1b", "#151c2a"],
    fog: "#0f1828", rainFog: "#111722", hemi: ["#7085b5", "#121624", 0.4], sun: ["#eef2ff", 2.1],
    dir: [0.12, 0.96, 0.25], tint: "#36415f", cloud: "#2b3447", lamps: 1, stars: true,
  },
};

const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const gradient = (stops) => canvasTexture(4, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, stops[0]); gr.addColorStop(0.55, stops[1]); gr.addColorStop(1, stops[2]);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
// Caja con la cara "skin" distinta: three dibuja una vez por tramo, así que
// se juntan las caras seguidas que comparten material.
function facedBox(w, h, d, plain, skin, faces) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  geometry.clearGroups();
  for (let face = 0; face < 6; face++) {
    const material = faces.includes(face) ? 1 : 0, last = geometry.groups.at(-1);
    if (last?.materialIndex === material) last.count += 6;
    else geometry.addGroup(face * 6, 6, material);
  }
  return new THREE.Mesh(geometry, [plain, skin]);
}
const world = (s, off, y) => { const p = trackXZ(s, off); return new V3(p.x, y, p.z); };

// Franja que sigue el óvalo entre dos distancias a la baranda (pista, desgaste).
function stripGeometry(off0, off1, y, uLen) {
  const step = 2, n = Math.ceil(LOOP / step);
  const uScale = LOOP / Math.max(1, Math.round(LOOP / uLen));
  const pos = [], uv = [], nrm = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const s = Math.min(LOOP, i * step);
    for (const [k, off] of [[0, off0], [1, off1]]) {
      const p = trackXZ(s, off);
      pos.push(p.x, y, p.z); uv.push(s / uScale, k); nrm.push(0, 1, 0);
    }
    if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return g;
}

// Objeto ubicado en coordenadas de pista: +x local hacia el avance, +z hacia afuera.
function placeOnTrack(obj, s, off = 0, y = 0) {
  const p = trackXZ(s, off);
  obj.position.set(p.x, y, p.z);
  obj.rotation.y = headingAngle(s);
  return obj;
}

// copa dorada del Gran Premio
function buildTrophy() {
  const gold = new THREE.MeshStandardMaterial({ color: "#ffd45e", metalness: 0.75, roughness: 0.25, emissive: "#8a5f00", emissiveIntensity: 0.55 });
  const profile = [[0, 0], [0.36, 0], [0.36, 0.1], [0.12, 0.18], [0.09, 0.48], [0.18, 0.58], [0.4, 0.78], [0.5, 1.2], [0.52, 1.34], [0.46, 1.34], [0.42, 1.1]];
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 28), gold));
  for (const side of [1, -1]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 20, Math.PI * 1.3), gold);
    handle.position.set(side * 0.5, 1.02, 0);
    handle.rotation.z = side > 0 ? -Math.PI * 0.65 : Math.PI * 0.35;
    g.add(handle);
  }
  return g;
}

export class Scene {
  constructor(canvas) {
    this.canvas = canvas;
    this.view = "auto";
    this.followIdx = null; // competidor elegido en la tabla
    this.shot = "";
    this.labels = true;
    this.reserved = []; // zonas de la pantalla ya ocupadas por la interfaz
    this.excitement = 0;
    this.cam = { s: 2, z: 1, off: 8, spread: 8 };
    this.cw = { s: 0, off: 30, y: 6 };
    this.cl = { s: 0, off: 8, y: 1 };
    this.camLook = new V3();
    this.particles = [];
    this.phases = [];
    this.lastPhase = [];
    this.horses = [];
    this.snap = false;
    this.gateK = 0;
    this.podiumT = 0;
    this.podiumShift = 0;
    this.podiumOn = false;
    this.time = 0;

    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;

    this.overlay = document.createElement("canvas");
    this.overlay.className = "overlay";
    this.overlay.setAttribute("aria-hidden", "true");
    canvas.after(this.overlay);
    // la viñeta va en su propio lienzo: se pinta al cambiar de tamaño y no en cada cuadro
    this.shade = document.createElement("canvas");
    this.shade.className = "overlay";
    this.shade.setAttribute("aria-hidden", "true");
    canvas.after(this.shade);
    this.peek = createPeek(canvas);
    this.octx = this.overlay.getContext("2d");

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.4, 4000);
    this.glow = new Glow(r, this.scene, this.camera);
    this.skies = new Map();
    this.worlds = new Map();

    this.buildLights();
    this.buildGround();
    this.buildRails();
    this.buildMarkers();
    this.buildStand();
    this.buildSky();
    this.buildLamps();
    this.buildPodium();
    this.course = buildCourse();
    this.scene.add(this.course.group);
    this.rainbow = createRainbow();
    this.scene.add(this.rainbow.group);
    this.buildShowcase();
    this.bigScreen = new BigScreen(this.scene, -22, -50);
    this.fireworks = new Fireworks(this.scene);
    this.drones = createDrones(this.scene);
    this.buildEffects();
    this.buildMiniMap();
    this.setEnvironment("day", false, "classic");
    this.resize();
  }

  // ---- mundo --------------------------------------------------------------------
  buildLights() {
    this.hemi = new THREE.HemisphereLight("#dfe9f2", "#4c5b2c", 1.15);
    this.sun = new THREE.DirectionalLight("#fff1d8", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 160 });
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.02;
    // relleno suave desde la cámara, para que nada quede a contraluz
    this.fill = new THREE.DirectionalLight("#e8efff", 0.55);
    this.scene.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
  }

  buildGround() {
    const s = this.scene;
    this.groundMat = new THREE.MeshStandardMaterial({ roughness: 1 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), this.groundMat);
    ground.rotation.x = -Math.PI / 2; ground.position.set(CENTER.x, 0, CENTER.z);
    ground.receiveShadow = true; s.add(ground);

    this.turfMat = new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide });
    const track = new THREE.Mesh(stripGeometry(-0.4, RAIL_OUT + 0.4, 0.01, 14), this.turfMat);
    track.receiveShadow = true; s.add(track);

    this.wearMat = new THREE.MeshStandardMaterial({ color: "#8a7a4c", roughness: 1, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
    const wear = new THREE.Mesh(stripGeometry(0.4, 2.2, 0.015, 14), this.wearMat);
    wear.receiveShadow = true; s.add(wear);
  }

  buildRails() {
    const s = this.scene;
    const white = new THREE.MeshStandardMaterial({ color: "#f4f2ec", roughness: 0.5 });
    const gap = 2.5, per = Math.floor(LOOP / gap);
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 1.0, 0.08), white, per * 2);
    const bars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), white, per * 2);
    this.railMat = white;
    this.hedgeMat = new THREE.MeshStandardMaterial({ color: "#37552f", roughness: 1 });
    const hedge = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.hedgeMat, per);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new V3(1, 1, 1), P = new V3(), E = new THREE.Euler();
    const UP = new V3(0, 1, 0), D = new V3();
    let k = 0;
    for (const off of [0, RAIL_OUT]) {
      for (let i = 0; i < per; i++) {
        const s0 = i * gap, s1 = (i + 1) * gap;
        const a = trackXZ(s0, off), b = trackXZ(s1, off);
        Q.setFromEuler(E.set(0, headingAngle(s0), 0));
        posts.setMatrixAt(k, M.compose(P.set(a.x, 0.5, a.z), Q, S.set(1, 1, 1)));
        D.set(b.x - a.x, 0, b.z - a.z);
        const len = D.length(); D.normalize();
        Q.setFromUnitVectors(UP, D);
        bars.setMatrixAt(k, M.compose(P.set((a.x + b.x) / 2, 1.02, (a.z + b.z) / 2), Q, S.set(1, len + 0.02, 1)));
        k++;
      }
    }
    for (let i = 0; i < per; i++) {
      const sm = (i + 0.5) * gap, p = trackXZ(sm, -2.2);
      Q.setFromEuler(E.set(0, headingAngle(sm), 0));
      hedge.setMatrixAt(i, M.compose(P.set(p.x, 0.5, p.z), Q, S.set(gap + 0.15, 1.0, 1.1)));
    }
    posts.castShadow = bars.castShadow = hedge.castShadow = true;
    hedge.receiveShadow = true;
    s.add(posts, bars, hedge);
  }

  buildMarkers() {
    const s = new THREE.Group();
    this.scene.add(s);
    const white = new THREE.MeshStandardMaterial({ color: "#f4f2ec", roughness: 0.5 });
    for (let d = 100; d < DISTANCE; d += 100) {
      const rem = DISTANCE - d;
      const g = placeOnTrack(new THREE.Group(), d, -0.5);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), white);
      pole.position.y = 1.3; pole.castShadow = true; g.add(pole);
      const tex = canvasTexture(256, 196, (c, w, h) => {
        c.fillStyle = rem <= 200 ? "#b3201f" : "#1d3a6b"; c.fillRect(0, 0, w, h);
        c.strokeStyle = "#f4f2ec"; c.lineWidth = 10; c.strokeRect(6, 6, w - 12, h - 12);
        c.fillStyle = "#fff"; c.font = "bold 110px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(String(rem), w / 2, h / 2 + 6);
      });
      const sign = facedBox(0.95, 0.72, 0.06, white, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), [4]);
      sign.position.y = 2.95; sign.castShadow = true; g.add(sign);
      s.add(g);
    }
    // meta
    const fin = placeOnTrack(new THREE.Group(), DISTANCE, 0);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.24, RAIL_OUT), new THREE.MeshStandardMaterial({ color: "#fafaf5", roughness: 0.8 }));
    line.rotation.x = -Math.PI / 2; line.position.set(0, 0.02, RAIL_OUT / 2); line.receiveShadow = true; fin.add(line);
    const discTex = canvasTexture(256, 256, (c, w) => {
      c.fillStyle = "#b3201f"; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 2, 0, TAU); c.fill();
      c.fillStyle = "#f4f2ea"; c.beginPath(); c.arc(w / 2, w / 2, w * 0.3, 0, TAU); c.fill();
      c.fillStyle = "#b3201f"; c.font = "bold 46px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText("META", w / 2, w / 2 + 2);
    });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.2, 10), white);
    post.position.set(0, 2.1, -0.5); post.castShadow = true; fin.add(post);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.6, 40), new THREE.MeshStandardMaterial({ map: discTex, roughness: 0.5, transparent: true, side: THREE.DoubleSide }));
    disc.position.set(0, 4.75, -0.5); fin.add(disc);
    this.photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(RAIL_OUT, 3.4),
      new THREE.MeshBasicMaterial({ color: "#e01e1e", transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }));
    this.photoPlane.rotation.y = Math.PI / 2; this.photoPlane.position.set(0, 1.7, RAIL_OUT / 2);
    this.photoPlane.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(RAIL_OUT, 3.4)), new THREE.LineBasicMaterial({ color: "#ff2b2b" })));
    this.photoPlane.visible = false; fin.add(this.photoPlane);
    s.add(fin);
    mergeScenery(s, new Set([this.photoPlane]));
  }

  buildStand() {
    // tribuna por fuera de la recta final, frente a la meta
    const g = placeOnTrack(new THREE.Group(), (STAND_S0 + STAND_S1) / 2, 0);
    const len = STAND_S1 - STAND_S0, z0 = STAND_Z0, TIERS = 9;
    const concrete = (this.concreteMat = new THREE.MeshStandardMaterial({ color: "#e7e1d2", roughness: 0.9 }));
    for (let k = 0; k < TIERS; k++) {
      const top = 0.9 * (k + 1);
      const step = new THREE.Mesh(new THREE.BoxGeometry(len, top, 1.4), concrete);
      step.position.set(0, top / 2, z0 + k * 1.4); step.castShadow = step.receiveShadow = true; g.add(step);
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(len, 13, 0.6), concrete);
    back.position.set(0, 6.5, z0 + TIERS * 1.4); back.castShadow = true; g.add(back);
    this.roofMat = new THREE.MeshStandardMaterial({ color: "#1f4a34", roughness: 0.7 });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 4, 0.35, 17), this.roofMat);
    roof.position.set(0, 13.4, z0 + 5.6); roof.rotation.x = 0.06; roof.castShadow = true; g.add(roof);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(len + 4, 0.7, 0.2), new THREE.MeshStandardMaterial({ color: "#c9a54b", roughness: 0.5 }));
    trim.position.set(0, 12.9, z0 - 2.9); g.add(trim);
    for (let x = -len / 2; x <= len / 2; x += 26) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 13, 10), concrete);
      col.position.set(x, 6.5, z0 - 2.2); col.castShadow = true; g.add(col);
    }
    // público: un cuerpo y una cabeza por persona, instanciados
    const r = rng(4242);
    const people = [];
    for (let k = 0; k < TIERS; k++) {
      for (let x = -len / 2 + 0.6; x < len / 2 - 0.6; x += 0.78 + r() * 0.25) {
        if (r() < 0.12) continue;
        people.push({ x, k, eager: 0.4 + r() * 0.6, ph: r() * TAU, sp: 7 + r() * 4 });
      }
    }
    const N = people.length;
    const shirts = ["#b0182a", "#f2efe6", "#1d4cb8", "#e8b923", "#2a2a2a", "#e35d12", "#3f6b3a", "#d9468f", "#8d877f", "#6b1f7a", "#24aaa8"];
    const skins = ["#e2b996", "#c68e63", "#8d5a3b", "#f1cfb0"];
    const bodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.42, 3, 8), new THREE.MeshStandardMaterial({ roughness: 0.9 }), N);
    const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.8 }), N);
    const C = new THREE.Color();
    people.forEach((p, i) => {
      bodies.setColorAt(i, C.set(shirts[(r() * shirts.length) | 0]));
      heads.setColorAt(i, C.set(skins[(r() * skins.length) | 0]));
    });
    mergeScenery(g); // gradas, pilares y techo
    g.add(bodies, heads);
    this.waveFlags = buildFlags(g, { from: -len / 2 + 6, to: len / 2 - 6, y: 13.5, z: z0 + 1 });
    this.crowd = { people, bodies, heads, z0, lastE: 1 };
    const finish = DISTANCE - (STAND_S0 + STAND_S1) / 2;
    this.fans = new Fans(g, { from: finish - 125, to: finish + 22, z0 });
    this.scene.add(g);
    this.updateCrowd(0);
    // así el público no se dibuja cuando la tribuna queda fuera de cuadro; el
    // margen cubre a la gente cuando se para y salta
    for (const mesh of [bodies, heads]) {
      mesh.computeBoundingSphere();
      mesh.boundingSphere.radius += 2;
    }
  }

  // qué lienzo se entusiasma: el de quien está en la tarima, o el del puntero
  updateFans(t, pre) {
    const horses = this.race.horses;
    const out = (h) => h.collapse && t > h.collapse.t;
    let star = this.showIdx;
    if (star == null && this.podiumOn) star = this.podiumOrder[0];
    if (star == null && !pre) star = horses.filter((h) => !out(h)).reduce((a, b) => (posAt(b, t) > posAt(a, t) ? b : a), horses[0]).idx;
    this.fans.update(this.time, this.excitement, (i) => (!pre && out(horses[i]) ? 0 : i === star ? 2 : 1));
  }

  updateCrowd(time) {
    const { people, bodies, heads, z0 } = this.crowd;
    const e = this.excitement;
    if (e <= 0.05 && this.crowd.lastE <= 0.05) return; // sentados y quietos: no hay nada que recalcular
    this.crowd.lastE = e;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new V3(1, 1, 1), P = new V3();
    const standAll = smooth(0.3, 0.75, e);
    const jumpAll = smooth(0.55, 0.95, e);
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      const seat = 0.9 * (p.k + 1);
      const stand = standAll * p.eager;
      const jump = jumpAll * p.eager * 0.28 * Math.max(0, Math.sin(time * p.sp + p.ph));
      const y = seat + 0.32 + stand * 0.28 + jump;
      const z = z0 + p.k * 1.4 - 0.25;
      bodies.setMatrixAt(i, M.compose(P.set(p.x, y, z), Q, S.set(1, 0.85 + stand * 0.3, 1)));
      heads.setMatrixAt(i, M.compose(P.set(p.x, y + 0.5 + stand * 0.08, z), Q, S.set(1, 1, 1)));
    }
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
  }

  buildSky() {
    const s = this.scene;
    this.clouds = new THREE.Group();
    s.add(this.clouds);
    // nubes
    this.cloudMat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8, fog: false });
    const crnd = rng(777);
    const BLOBS = 4, CLUSTERS = 26;
    const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), this.cloudMat, BLOBS * CLUSTERS);
    const cluster = new THREE.Object3D(), puff = new THREE.Object3D(), matrix = new THREE.Matrix4();
    for (let k = 0; k < CLUSTERS; k++) {
      const a = crnd() * TAU, dist = 1900 + crnd() * 300;
      cluster.position.set(CENTER.x + Math.cos(a) * dist, 260 + crnd() * 140, CENTER.z + Math.sin(a) * dist);
      cluster.rotation.y = -a + Math.PI / 2;
      cluster.updateMatrix();
      // primero las de las puntas: vistas desde la pista quedan más atrás y se transparentan igual
      [0, 3, 1, 2].forEach((j, i) => {
        puff.position.set(j * 26, (j % 2) * 5, 0);
        puff.scale.set(30, 9, 10);
        puff.updateMatrix();
        puffs.setMatrixAt(k * BLOBS + i, matrix.multiplyMatrices(cluster.matrix, puff.matrix));
      });
    }
    puffs.renderOrder = -1; // lo más lejano: antes que cualquier otra transparencia
    puffs.frustumCulled = false;
    this.clouds.add(puffs);
    // estrellas
    const sp = [];
    const srnd = rng(99);
    for (let k = 0; k < 1500; k++) {
      const a = srnd() * TAU, e = Math.asin(0.08 + srnd() * 0.92);
      sp.push(Math.cos(a) * Math.cos(e) * 3000, Math.sin(e) * 3000, Math.sin(a) * Math.cos(e) * 3000);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: "#ffffff", size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 }));
    this.stars.position.set(CENTER.x, 0, CENTER.z);
    this.stars.renderOrder = -2; // detrás de las nubes
    s.add(this.stars);
  }

  // Cada mundo se arma la primera vez que se usa y después solo se muestra u oculta.
  worldFor(key) {
    if (!this.worlds.has(key)) {
      const def = WORLDS[key];
      const group = new THREE.Group();
      this.scene.add(group);
      const api = def.build(group);
      const surface = (spec, repeat) => {
        const tex = canvasTexture(256, 256, (g, w, h) => {
          g.fillStyle = spec.base; g.fillRect(0, 0, w, h);
          if (spec.stripe) { g.fillStyle = spec.stripe; g.fillRect(0, 0, w / 2, h); }
          speckle(g, w, h, spec.specks, repeat ? 4000 : 3000, repeat ? 3 : 2);
          if (spec.grid) {
            g.strokeStyle = spec.grid; g.lineWidth = 5; g.strokeRect(0, 0, w, h);
            g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
          }
        }, repeat || [1, 1]);
        return tex;
      };
      const turf = def.turf ?? { base: "#64923f", stripe: "#72a249", specks: ["rgba(45,95,20,.22)", "rgba(65,120,35,.22)"] };
      const ground = def.ground ?? { base: "#4b7130", specks: ["rgba(30,60,15,.3)", "rgba(65,105,28,.3)"] };
      this.worlds.set(key, { def, group, api, turf: surface(turf), ground: surface(ground, [200, 200]) });
    }
    return this.worlds.get(key);
  }

  applyWorld(key) {
    const world = this.worldFor(key);
    for (const w of this.worlds.values()) w.group.visible = w === world;
    const { def } = world;
    for (const [mat, tex, spec] of [[this.turfMat, world.turf, def.turf], [this.groundMat, world.ground, def.ground]]) {
      mat.map = tex;
      mat.emissiveMap = spec?.grid ? tex : null;
      mat.emissive.set(spec?.grid ? "#ffffff" : "#000000");
      mat.emissiveIntensity = spec?.glow ?? 1;
      mat.needsUpdate = true;
    }
    this.wearMat.color.set(def.wear ?? "#8a7a4c");
    this.railMat.color.set(def.rail ?? "#f4f2ec");
    this.railMat.emissive.set(def.railGlow ? def.rail : "#000000");
    this.railMat.emissiveIntensity = def.railGlow ?? 1;
    this.hedgeMat.color.set(def.hedge ?? "#37552f");
    this.roofMat.color.set(def.roof ?? "#1f4a34");
    this.concreteMat.color.set(def.concrete ?? "#e7e1d2");
    this.clouds.visible = !def.noClouds && !def.stars;
    this.world = world;
  }

  buildLamps() {
    // torres de iluminación por fuera de la pista
    const glowTex = canvasTexture(64, 64, (c, w) => {
      const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      g.addColorStop(0, "rgba(255,250,235,1)"); g.addColorStop(0.25, "rgba(255,240,200,0.55)"); g.addColorStop(1, "rgba(255,240,200,0)");
      c.fillStyle = g; c.fillRect(0, 0, w, w);
    });
    const poleMat = new THREE.MeshStandardMaterial({ color: "#5d625f", roughness: 0.6 });
    this.lampMat = new THREE.MeshStandardMaterial({ color: "#222", emissive: "#fff4d6", emissiveIntensity: 0, roughness: 0.4 });
    this.glows = [];
    const towers = new THREE.Group();
    this.scene.add(towers);
    for (let sAt = 30; sAt < LOOP; sAt += 75) {
      if (sAt > STAND_S0 - 10 && sAt < STAND_S1 + 10) continue;
      const g = placeOnTrack(new THREE.Group(), sAt, RAIL_OUT + 7);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 22, 8), poleMat);
      pole.position.y = 11; pole.castShadow = true; g.add(pole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.4, 0.5), this.lampMat);
      head.position.set(0, 22.4, -0.4); head.rotation.x = -0.35; g.add(head);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
      glow.position.set(0, 22.2, -0.9); glow.scale.set(16, 10, 1); g.add(glow);
      this.glows.push(glow);
      towers.add(g);
    }
    mergeScenery(towers);
  }

  buildPodium() {
    const g = placeOnTrack(new THREE.Group(), PODIUM_S, PODIUM_OFF);
    const ivory = new THREE.MeshStandardMaterial({ color: "#f1ead6", roughness: 0.7 });
    this.podiumSpots = [];
    const blocks = [[-4.4, 1.15, 2], [0, 1.7, 1], [4.4, 0.8, 3]];
    for (const [x, h, place] of blocks) {
      const tex = canvasTexture(256, 128, (c, w, hh) => {
        c.fillStyle = "#0e2a1f"; c.fillRect(0, 0, w, hh);
        c.fillStyle = "#c9a54b"; c.font = "bold 92px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(`${place}°`, w / 2, hh / 2 + 4);
      });
      const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
      const b = facedBox(4.1, h, 2.4, ivory, face, [4, 5]);
      b.position.set(x, h / 2, 0); b.castShadow = b.receiveShadow = true; g.add(b);
      this.podiumSpots[place - 1] = { x, h };
    }
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), new THREE.MeshStandardMaterial({ color: "#7b1e2b", roughness: 0.9 }));
    carpet.rotation.x = -Math.PI / 2; carpet.position.y = 0.03; carpet.receiveShadow = true; g.add(carpet);
    this.trophy = buildTrophy();
    this.trophy.position.set(0, this.podiumSpots[0].h + 4.3, 0);
    this.trophy.visible = false;
    g.add(this.trophy);
    this.podium = g;
    this.scene.add(g);
    g.updateMatrixWorld(true);
  }

  buildShowcase() {
    const g = placeOnTrack(new THREE.Group(), SHOW_S, SHOW_OFF);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.36, 48), new THREE.MeshStandardMaterial({ color: "#14241c", roughness: 0.4, metalness: 0.4 }));
    disc.position.y = 0.18; disc.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.07, 8, 64), new THREE.MeshStandardMaterial({ color: "#222", emissive: "#ffd36a", emissiveIntensity: 2 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.37;
    // foco propio para que se vean bien a cualquier hora
    const spot = new THREE.PointLight("#fff1d6", 45, 14, 1.6);
    spot.position.set(1.5, 4.2, -3.2);
    g.add(disc, rim, spot);
    g.visible = false;
    this.showcase = g;
    this.scene.add(g);
    this.showIdx = null;
    this.showT = 0;
  }

  /** Muestra a un solo competidor en la tarima; null vuelve a la carrera. */
  present(idx) {
    if (idx === this.showIdx) return;
    this.showIdx = idx;
    this.showT = 0;
    this.showcase.visible = idx != null;
    for (const H of this.horses) H.root.visible = true;
    if (idx == null) { this.camera.clearViewOffset(); this.snap = true; }
  }

  showcaseCamera(dt) {
    this.showT += dt;
    const P = this.showcase.position;
    // se mira desde el césped interior hacia la tribuna, girando un poco
    const ang = this.showcase.rotation.y + Math.PI + 0.55 - this.showT * 0.3;
    const narrow = this.camera.aspect < 1.2;
    const r = (narrow ? 9.6 : 8.6) - Math.min(0.8, this.showT * 0.5);
    this.showAngle = ang;
    this.camera.position.set(P.x + Math.sin(ang) * r, 2.5, P.z + Math.cos(ang) * r);
    this.camLook.set(P.x, 1.75, P.z);
    this.camera.lookAt(this.camLook);
    // deja el lado derecho (o abajo, en celular) libre para la ficha
    this.camera.setViewOffset(this.W, this.H, narrow ? 0 : this.W * 0.16, narrow ? this.H * 0.12 : 0, this.W, this.H);
  }

  buildEffects() {
    const s = this.scene;
    this.clods = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 }), MAX_PARTICLES);
    this.clods.count = 0; this.clods.frustumCulled = false;
    this.clods.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PARTICLES * 3), 3);
    s.add(this.clods);
    // lluvia
    const N = 2200;
    this.rainData = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 80, y: Math.random() * 24, z: (Math.random() - 0.5) * 70 }));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    this.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: "#d2dce6", transparent: true, opacity: 0.45 }));
    this.rain.frustumCulled = false; this.rain.visible = false; s.add(this.rain);
    // papel picado del podio
    const C = 500;
    this.confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 0.08), new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), C);
    this.confetti.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(C * 3), 3);
    const cols = ["#c9a54b", "#f5efe0", "#b0182a", "#1c7f37", "#1d4cb8", "#e0c274"].map((c) => new THREE.Color(c));
    this.confData = Array.from({ length: C }, (_, i) => {
      this.confetti.setColorAt(i, cols[i % cols.length]);
      return { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, w: 0 };
    });
    this.confetti.count = 0; this.confetti.frustumCulled = false;
    s.add(this.confetti);
  }

  buildGate(n) {
    if (this.gate) {
      this.scene.remove(this.gate);
      this.gate.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
    }
    const g = placeOnTrack(new THREE.Group(), 0, 0);
    const frame = new THREE.MeshStandardMaterial({ color: "#2f5d3a", roughness: 0.6 });
    const door = new THREE.MeshStandardMaterial({ color: "#3b7448", roughness: 0.5 });
    const pad = new THREE.MeshStandardMaterial({ color: "#d9d4c2", roughness: 0.8 });
    const xf = 0.25, xb = -3.0, top = 2.9;
    const zA = laneOffset(0) - LANE / 2, zB = laneOffset(n - 1) + LANE / 2;
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    for (let k = 0; k <= n; k++) {
      const z = zA + k * LANE;
      add(new THREE.BoxGeometry(0.12, top, 0.12), frame, xf, top / 2, z);
      add(new THREE.BoxGeometry(0.12, top, 0.12), frame, xb, top / 2, z);
      add(new THREE.BoxGeometry(xf - xb, 0.14, 0.14), frame, (xf + xb) / 2, top, z);
      add(new THREE.BoxGeometry(xf - xb - 0.4, 0.22, 0.1), pad, (xf + xb) / 2, 1.35, z);
    }
    for (const x of [xf, xb]) add(new THREE.BoxGeometry(0.16, 0.3, zB - zA + 0.2), frame, x, top + 0.1, (zA + zB) / 2);
    const banner = canvasTexture(512, 64, (c, w, h) => {
      c.fillStyle = "#2f5d3a"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#e9e0c9"; c.font = "bold 34px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText("THE HORSE RACING", w / 2, h / 2 + 2);
    });
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(8, zB - zA), 0.5), new THREE.MeshStandardMaterial({ map: banner, roughness: 0.6 }));
    ban.position.set(xf + 0.09, top + 0.1, (zA + zB) / 2); ban.rotation.y = Math.PI / 2; g.add(ban);
    this.doors = [];
    const leafW = LANE / 2 - 0.08;
    for (let l = 0; l < n; l++) {
      const z = laneOffset(l);
      for (const side of [-1, 1]) {
        const hinge = new THREE.Group(); hinge.position.set(xf + 0.06, 0, z + side * (LANE / 2 - 0.04));
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.5, leafW), door);
        leaf.position.set(0, 1.15, -side * leafW / 2); leaf.castShadow = true; hinge.add(leaf);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, leafW), pad);
        stripe.position.set(0, 1.75, -side * leafW / 2); hinge.add(stripe);
        hinge.userData.side = side;
        g.add(hinge); this.doors.push(hinge);
      }
    }
    for (const hinge of this.doors) mergeRigid(hinge);
    mergeScenery(g, new Set(this.doors));
    this.gate = g;
    this.scene.add(g);
  }

  setEnvironment(hour, rain, worldKey) {
    this.applyWorld(worldKey);
    const { def, api } = this.world;
    const H = { ...(HOURS[hour] || HOURS.day), ...def.hours?.[hour] };
    this.hour = hour; this.isRain = rain;
    const key = `${worldKey}-${hour}-${rain}`;
    if (!this.skies.has(key)) this.skies.set(key, gradient(rain ? def.rainSky ?? H.rainSky : H.sky));
    this.scene.background = this.skies.get(key);
    const night = hour === "night";
    const [near, far] = def.fogRange ?? [night ? 120 : 160, night ? 1000 : 1600];
    this.scene.fog = new THREE.Fog(rain ? def.rainFog ?? H.rainFog : H.fog, rain ? Math.min(80, near) : near, rain ? Math.min(600, far) : far);
    this.hemi.color.set(H.hemi[0]); this.hemi.groundColor.set(H.hemi[1]);
    this.hemi.intensity = H.hemi[2] * (rain ? 1.05 : 1);
    this.sun.color.set(H.sun[0]);
    this.sun.intensity = H.sun[1] * (rain ? (night ? 0.85 : 0.6) : 1);
    this.rainSun = this.sun.intensity;
    this.sunDir = new V3(...H.dir).normalize();
    this.turfMat.color.set(rain ? def.rainTint ?? "#7d8466" : "#ffffff");
    this.groundMat.color.set(rain ? def.rainTint ?? "#7f8a6c" : "#ffffff");
    api.tint?.(H.tint, rain);
    this.cloudMat.color.set(rain ? (night ? "#1a2030" : "#7d868d") : H.cloud);
    this.stars.visible = (H.stars || !!def.stars) && !rain;
    this.lampMat.emissiveIntensity = H.lamps * 3;
    for (const g of this.glows) { g.visible = H.lamps > 0; g.material.opacity = H.lamps; }
    this.rain.visible = rain && !def.weather;
    this.exposure = this.renderer.toneMappingExposure = night ? 1.15 : 1.05;
    this.glow.setMood(hour, def.glow);
  }

  buildMiniMap() {
    const pts = [];
    for (let s = 0; s <= LOOP; s += 8) pts.push(trackXZ(s, RAIL_OUT / 2));
    const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z);
    this.mm = { pts, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  }

  // ---- tamaño ------------------------------------------------------------------
  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.W = Math.max(320, r.width);
    this.H = Math.max(200, r.height);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const sharpness = this.look?.pixel ?? dpr; // los 8 bits se logran dibujando en chico
    this.renderer.setPixelRatio(sharpness);
    this.renderer.setSize(this.W, this.H, false);
    this.glow.setSize(this.W, this.H, sharpness);
    this.dpr = dpr;
    this.overlay.width = Math.round(this.W * dpr);
    this.overlay.height = Math.round(this.H * dpr);
    this.paintShade();
    this.camera.aspect = this.W / this.H;
    this.baseFov = this.camera.aspect < 1.2 ? 40 : FOV;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
  }

  get dragging() { return this.peek.moving; }

  paintShade() {
    const { W, H, shade } = this;
    shade.width = Math.round(W);
    shade.height = Math.round(H);
    const ctx = shade.getContext("2d");
    const g = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.8);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.26)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, shade.width, shade.height);
  }

  setLook(key) {
    this.look = LOOKS[key] ?? LOOKS.normal;
    this.canvas.style.imageRendering = this.look.pixel ? "pixelated" : "";
    this.resize();
  }

  // las fotos se sacan siempre nítidas, sea cual sea el estilo de imagen
  sharp(take) {
    const ratio = this.renderer.getPixelRatio();
    this.renderer.setPixelRatio(this.dpr);
    const dimmed = this.renderer.toneMappingExposure;
    this.renderer.toneMappingExposure = this.exposure ?? dimmed; // las fotos, con la luz normal
    const result = take();
    this.renderer.toneMappingExposure = dimmed;
    this.renderer.setPixelRatio(ratio);
    return result;
  }

  // ---- carrera -------------------------------------------------------------------
  reset(race) {
    this.race = race;
    this.peek.reset();
    const world = resolveWorld(race);
    this.antics?.dispose();
    this.antics = null;
    for (const H of this.horses) { this.scene.remove(H.root); disposeHorse(H); }
    if (this.rex) { this.scene.remove(this.rex.root); disposeHorse(this.rex); this.rex = null; }
    const mounts = resolveMounts(race), worn = resolveAccessories(race);
    this.horses = race.horses.map((h) => {
      const H = buildHorse({ ...h, mount: mounts[h.idx] });
      dress(H, WORLDS[world].outfit);
      accessorize(H, worn[h.idx], mounts[h.idx]);
      mergeRigid(H.root, namedParts(H));
      this.scene.add(H.root);
      return H;
    });
    if (race.cfg?.stunts) { this.rex = buildRex(race.horses[0]); mergeRigid(this.rex.root, namedParts(this.rex)); this.scene.add(this.rex.root); }
    this.lanes = planLanes(race);
    this.course.group.visible = this.stunts = !!race.cfg?.stunts;
    if (race.cfg?.antics) this.antics = new Antics(this.scene, race, this.horses, (i, t) => this.offsetOf(i, t));
    this.fans.setRace(race.horses);
    this.buildGate(race.n);
    this.gateK = 0;
    this.setEnvironment(resolveHour(race), !!race.rain, world);
    this.particles = [];
    this.phases = race.horses.map((h) => h.phase0);
    this.lastPhase = this.phases.slice();
    const mid = (laneOffset(0) + laneOffset(race.n - 1)) / 2;
    this.cam = { s: 2, z: 1, off: mid, spread: (race.n - 1) * LANE };
    this.stopPodium();
    this.fireworks.clear();
    this.drones.clear();
    this.followIdx = null;
    this.shot = "";
    this.snap = true;
  }

  offsetOf(i, t) { return this.lanes.at(i, t); }

  baseDist() {
    const hv = 2 * Math.tan((this.baseFov * Math.PI) / 360) * this.camera.aspect;
    return Math.max(24 / hv, 13 + this.cam.spread * 0.9);
  }

  frameFor(ha, hb, t, zMax = 1.85) {
    const oa = this.offsetOf(ha.idx, t), ob = this.offsetOf(hb.idx, t);
    const sep = Math.abs(oa - ob);
    const need = Math.max(11, 9 + sep * 1.3);
    return { zt: Math.max(1, Math.min(zMax, this.baseDist() / need)), off: (oa + ob) / 2 };
  }

  fieldStats(t, list) {
    let lo = Infinity, hi = -Infinity;
    for (const h of list) { const o = this.offsetOf(h.idx, t); lo = Math.min(lo, o); hi = Math.max(hi, o); }
    return { mid: (lo + hi) / 2, spread: hi - lo };
  }

  /** Colores del mundo para lo que se dibuja en canvas. */
  setTheme(theme) {
    this.theme = this.bigScreen.theme = theme;
    if (this.bigScreen.info) this.bigScreen.show(this.bigScreen.info);
  }

  /** Salta a cualquier instante de la carrera (Sala VAR). */
  seek(t) {
    this.phases = this.race.horses.map((h) => h.phase0 + posAt(h, t) / 6.8);
    this.lastPhase = this.phases.slice();
    this.particles = [];
  }

  // cámara libre: orbita al pelotón, o al competidor seguido
  freeCamera(t, view) {
    const race = this.race;
    const alive = race.horses.filter((h) => !(h.collapse && t > h.collapse.t));
    const followed = this.followIdx == null ? null : race.horses[this.followIdx];
    const group = followed ? [followed] : alive.length ? alive : race.horses;
    const xs = group.map((h) => posAt(h, t)), back = Math.min(...xs), front = Math.max(...xs);
    const s = (back + front) / 2 - 0.9, off = this.fieldStats(t, group).mid;
    // en la pista loca la cámara sube con ellos
    const stunt = this.stunts ? warp(s - 1) : null;
    const p = trackXZ(s + (stunt?.ds ?? 0), off + (stunt?.side ?? 0)), up = 1.5 + (stunt?.y ?? 0);
    // con el pelotón estirado se aleja lo necesario para que quepa
    const dist = view.dist * Math.max(1, Math.min(3, (front - back) / 16));
    const ang = headingAngle(s) + view.yaw;
    this.camLook.set(p.x, up, p.z);
    this.camera.position.set(
      p.x + Math.cos(ang) * Math.cos(view.pitch) * dist,
      up + Math.sin(view.pitch) * dist,
      p.z - Math.sin(ang) * Math.cos(view.pitch) * dist,
    );
    if (stunt?.loop) this.loopOrbit(view);
    this.camera.lookAt(this.camLook);
    this.snap = true;
  }

  // Sala VAR en el rizo: de cerca solo se vería la pista por debajo, así que se
  // parte del plano entero y se gira desde ahí con los mismos controles.
  loopOrbit(view) {
    const mid = COURSE.loop.from + COURSE.loop.length / 2, far = Math.max(1, 1.35 / this.camera.aspect);
    const from = trackXZ(mid + 34 * far, -38 * far), to = trackXZ(mid - 2, RAIL_OUT / 2);
    const x = from.x - to.x, z = from.z - to.z, k = view.dist / 13;
    const radius = Math.hypot(x, z) * k, around = Math.atan2(x, z) + view.yaw + 1.25;
    this.camLook.set(to.x, 13, to.z);
    this.camera.position.set(to.x + Math.sin(around) * radius, Math.max(1.5, 15 + (view.pitch - 0.22) * 40), to.z + Math.cos(around) * radius);
  }

  // sobrevuelo de apertura: desde lo alto del paisaje hasta la tribuna (p de 0 a 1)
  flyoverCamera(p) {
    const k = smooth(0, 1, p), mix = (a, b) => a + (b - a) * k;
    const center = new V3((this.mm.x0 + this.mm.x1) / 2, 0, (this.mm.z0 + this.mm.z1) / 2);
    this.camLook.copy(center).lerp(new V3(-20, 9, 24), k);
    const ang = mix(Math.PI + 2.3, Math.PI + 0.25), r = mix(245, 82);
    this.camera.position.set(this.camLook.x + Math.sin(ang) * r, mix(58, 24), this.camLook.z + Math.cos(ang) * r);
    // mundos con algo grande en el horizonte: se parte mirándolo y se gira a la tribuna
    const { vista } = this.world.def;
    if (vista) {
      const turn = smooth(0.4, 0.85, p);
      this.camLook.lerpVectors(new V3(vista.x, vista.y, vista.z), this.camLook.clone(), turn);
      this.camera.position.lerpVectors(new V3(center.x + 60 - 120 * p, 34, center.z + 140), this.camera.position.clone(), turn);
    }
    this.camera.lookAt(this.camLook);
    this.snap = true; // al volver a la carrera se corta, sin barrido
  }

  // Tiempo bala: con la carrera congelada, la cámara rodea al ganador. u va de 0 a 1.
  bulletCamera(u) {
    const at = this.horses[this.race.order[0]].root.position.clone().add(new V3(0, 1.6, 0));
    if (!this.orbit) {
      const d = this.camera.position.clone().sub(at);
      this.orbit = { angle: Math.atan2(d.x, d.z), radius: Math.hypot(d.x, d.z), height: d.y };
    }
    const { angle, radius, height } = this.orbit;
    const near = smooth(0, 0.3, u), a = angle + smooth(0, 1, u) * Math.PI * 1.7;
    const r = radius + (7.5 - radius) * near, y = height + (1.1 - height) * near + 1.4 * smooth(0.5, 1, u);
    this.camLook = at;
    this.camera.position.set(at.x + Math.sin(a) * r, at.y + y, at.z + Math.cos(a) * r);
    this.camera.lookAt(at);
    // lo que se cruce delante (el poste del disco, la baranda) no se dibuja
    this.camera.near = Math.max(0.4, r - 3.6);
    this.camera.updateProjectionMatrix();
    this.snap = true; // al seguir se corta, sin barrido
  }

  // mode: "pre" | "race" | "photo" | "focus" | "headon" | "bullet" | "podium" | "showcase" | "flyover"
  updateCamera(t, dtReal, dtRace, mode, focus) {
    const race = this.race;
    const c = this.cam;
    if (mode === "photo") return;
    this.pov = null;
    this.camera.up.set(0, 1, 0);
    if (mode === "bullet") { this.zoomLens(1); return this.bulletCamera(focus); }
    this.orbit = null;
    if (mode !== "photo" && this.camera.near > 0.5) { this.camera.near = 0.4; this.camera.updateProjectionMatrix(); }
    if (mode === "free") { this.zoomLens(1); return this.freeCamera(t, focus); }
    if (mode === "flyover") { this.zoomLens(1); return this.flyoverCamera(focus); }
    if (mode === "podium" || mode === "showcase") {
      this.zoomLens(1);
      return mode === "podium" ? this.podiumCamera(dtReal) : this.showcaseCamera(dtReal);
    }

    const alive = race.horses.filter((h) => !(h.collapse && t > h.collapse.t));
    let target, zt = 1, v = 0, lead = null, winnerDone = false;
    const field = this.fieldStats(t, alive.length ? alive : race.horses);
    let off = field.mid;

    if (mode === "pre") {
      target = 3; zt = 1.15;
    } else if (mode === "focus" || mode === "headon") {
      const a = focus[0], b = focus[1] || focus[0];
      const xa = posAt(a, t), xb = posAt(b, t);
      target = (xa + xb) / 2 + (focus.length === 1 ? -0.8 : 0.4);
      v = (speedAt(a, t) + speedAt(b, t)) / 2;
      ({ zt, off } = this.frameFor(a, b, t, focus.length === 1 ? 1.7 : 1.9));
    } else {
      const sorted = alive.map((h) => ({ h, x: posAt(h, t) })).sort((a, b) => b.x - a.x);
      lead = sorted[0];
      const second = sorted[1] || sorted[0];
      winnerDone = t >= race.horses[race.order[0]].finishT;
      if (winnerDone) {
        target = DISTANCE + 3; zt = 1.15;
      } else {
        const close = smooth(95, 15, DISTANCE - lead.x);
        const top = sorted.slice(0, Math.min(4, sorted.length));
        let pack = top.reduce((a, s) => a + s.x, 0) / top.length;
        pack = Math.max(pack, lead.x - 11);
        const duel = (lead.x + second.x) / 2 + 0.4;
        target = pack + (duel - pack) * close;
        v = speedAt(lead.h, t);
        const f = this.frameFor(lead.h, second.h, t);
        zt = 1 + (f.zt - 1) * close;
        off = off + (f.off - off) * close;
      }
    }

    if (this.snap) {
      c.s = target; c.z = zt; c.off = off; c.spread = field.spread;
    } else {
      c.s += v * dtRace;
      c.s += (target - c.s) * lerpK(3.2, dtReal);
      c.z += (zt - c.z) * lerpK(2.4, dtReal);
      c.off += (off - c.off) * lerpK(2.4, dtReal);
      c.spread += (field.spread - c.spread) * lerpK(1.5, dtReal);
    }

    const piece = mode === "race" && !winnerDone && this.stunts ? this.setPiece(t) : null;
    let view = piece ? piece : mode === "pre" ? "gate" : mode === "headon" ? "headon" : mode === "race" && !winnerDone ? this.view : "tv";
    let star = lead; // competidor que siguen las tomas cortas
    if (mode === "race" && !winnerDone && lead && !piece) {
      let idx = this.followIdx;
      if (view === "auto") {
        // el jinete de la cámara subjetiva cambia cada tanto
        const shot = directorShot({ t, leadX: lead.x, antics: this.antics, fallback: (race.seed + Math.floor(t / 9)) % race.n });
        view = shot.view;
        idx = shot.idx;
      }
      if (idx != null && race.horses[idx] && ["close", "side", "jockey", "pov"].includes(view)) star = { h: race.horses[idx], x: posAt(race.horses[idx], t) };
      // al cambiar de toma se corta en seco
      const key = `${view}-${view === "tv" || view === "back" ? "" : idx}`;
      if (key !== this.shot) { this.shot = key; this.snap = true; }
    } else if (view === "auto") view = "tv";
    if (piece && this.shot !== piece) { this.shot = piece; this.snap = true; }
    let want, look;
    if (view === "gate") {
      const span = (race.n - 1) * LANE;
      want = { s: 10 + span * 0.45, off: c.off + 9 + span * 0.75, y: 2.6 + span * 0.12 };
      look = { s: -1.0, off: c.off - span * 0.1, y: 1.2 };
    } else if (view === "headon") {
      want = { s: DISTANCE + 13, off: c.off + 1.2, y: 1.9 };
      look = { s: DISTANCE - 10, off: c.off, y: 1.3 };
    } else if (view === "loop") {
      // plano fijo en tres cuartos, desde el césped interior: el rizo entero
      const mid = COURSE.loop.from + COURSE.loop.length / 2;
      const far = Math.max(1, 1.35 / this.camera.aspect);
      want = { s: mid + 34 * far, off: -38 * far, y: 13 };
      look = { s: mid - 2, off: RAIL_OUT / 2, y: 11 };
    } else if (view === "ring") {
      // desde adelante, a ras de pista: vienen atravesando las llamas
      want = { s: COURSE.ring.at + 27, off: RAIL_OUT / 2 - 3, y: 3.4 };
      look = { s: COURSE.ring.at, off: RAIL_OUT / 2, y: 4.8 };
    } else if (view === "rex") {
      // delante del pelotón mirando atrás: el T-Rex llena el cielo y la cámara tiembla
      const rex = this.rexAt(t);
      want = { s: rex.lead + 15, off: RAIL_OUT + 1, y: 4.2 + Math.sin(this.time * 15.7) * 0.14 };
      look = { s: (rex.lead + rex.s) / 2 - 2, off: RAIL_OUT / 2, y: 5.2 };
    } else if (view === "close" && star) {
      const lo = this.offsetOf(star.h.idx, t), lift = this.liftOf(star.h.idx, t);
      want = { s: star.x + 4.2, off: lo + 6.2, y: 1.75 + lift * 0.5 };
      look = { s: star.x - 1.6, off: lo, y: 1.25 + lift };
    } else if (view === "side" && star) {
      const lo = this.offsetOf(star.h.idx, t), lift = this.liftOf(star.h.idx, t);
      // algo en alto para mirar por encima de los que van por fuera
      want = { s: star.x + 2.6, off: lo + 8.6 + lift * 1.4, y: 4.3 };
      look = { s: star.x - 1.1, off: lo, y: 1.25 + lift * 0.85 };
    } else if (view === "jockey" && star) {
      const lo = this.offsetOf(star.h.idx, t), lift = this.liftOf(star.h.idx, t);
      want = { s: star.x - 6.6, off: lo + 0.35, y: 4.3 + lift };
      look = { s: star.x + 6, off: lo, y: 0.7 + lift };
    } else if (view === "pov" && star) {
      // desde la montura: la cámara se coloca al dibujar, cuando el caballo ya está en su pose
      const fell = star.h.collapse && t > star.h.collapse.t;
      const rider = fell ? lead : star;
      this.pov = { idx: rider.h.idx, s: rider.x + 9, off: this.offsetOf(rider.h.idx, t), lift: this.liftOf(rider.h.idx, t) };
      this.zoomLens(1.35);
      this.camera.clearViewOffset();
      this.camLook = world(this.pov.s, this.pov.off, -0.2 + this.pov.lift);
      this.snap = true;
      return;
    } else if (view === "back") {
      want = { s: c.s - 16, off: c.off + 9, y: 7 };
      look = { s: c.s + 4, off: c.off, y: 0.9 };
    } else {
      const d = this.baseDist() / c.z;
      const y = 1.2 + d * 0.21;
      want = { s: c.s + 1.2, off: c.off + d, y };
      look = { s: c.s + 0.3, off: c.off, y: y - d * 0.118 };
    }
    if (this.snap || ["tv", "gate", "headon", "loop", "ring", "rex"].includes(view)) {
      Object.assign(this.cw, want); Object.assign(this.cl, look);
      this.snap = false;
    } else {
      const k = lerpK(3.5, dtReal);
      for (const [cur, tg] of [[this.cw, want], [this.cl, look]]) {
        cur.s += v * dtRace;
        cur.s += (tg.s - cur.s) * k; cur.off += (tg.off - cur.off) * k; cur.y += (tg.y - cur.y) * k;
      }
    }
    this.camera.clearViewOffset();
    this.zoomLens(view === "headon" ? 0.55 : 1); // la llegada de frente, con teleobjetivo
    this.camera.position.copy(world(this.cw.s, this.cw.off, this.cw.y));
    this.camLook = world(this.cl.s, this.cl.off, this.cl.y);
    this.camera.lookAt(this.camLook);
  }

  // Primera persona: los ojos del jinete, mirando entre las orejas. El torso se esconde; quedan las manos.
  rideAlong() {
    const riding = this.pov && !this.podiumOn && this.showIdx == null ? this.pov.idx : null;
    // en el rizo la cámara sale de la montura y lo sigue de atrás, atornillada: se ve el mundo al revés
    const looping = riding != null && this.stunts && warp(this.pov.s - 9 - NOSE).loop;
    const idx = looping ? null : riding;
    if (looping) {
      const { root } = this.horses[riding];
      root.updateMatrixWorld(true);
      this.camera.position.copy(onPath(this.pov.s - 9 - NOSE - 8, this.pov.off, 4.6));
      this.camera.up.set(0, 1, 0).applyQuaternion(root.quaternion);
      this.camera.lookAt(root.localToWorld(new V3(1.5, 2, 0)));
    }
    this.horses.forEach((H, i) => {
      const arms = H.arms.map((a) => a.sh);
      for (const part of H.upper.children) if (!arms.includes(part)) part.visible = i !== idx;
    });
    const near = idx == null ? 0.4 : 0.1;
    if (this.camera.near !== near) { this.camera.near = near; this.camera.updateProjectionMatrix(); }
    if (idx == null) return;
    const H = this.horses[idx], seat = H.jockey.parent;
    H.root.updateMatrixWorld(true);
    // los ojos van por encima de la cabeza, tenga el tamaño que tenga
    const top = new THREE.Box3().setFromObject(H.head).max.y - H.root.position.y;
    const ground = seat.getWorldPosition(new V3()).y - H.root.position.y;
    const eye = Math.max(2.5, top - ground + 0.3) + H.jockey.position.y;
    this.camera.position.copy(seat.localToWorld(new V3(-0.05, eye, 0)));
    this.camera.lookAt(this.camLook);
  }

  // dónde va el T-Rex en el instante t: detrás del último, hasta plantarse antes de la recta
  rexAt(t) {
    const running = this.race.horses.filter((h) => !(h.collapse && t > h.collapse.t)).map((h) => posAt(h, t) - NOSE);
    const lead = Math.max(...running), s = Math.min(Math.min(...running) - REX.gap, REX.until);
    return { lead, s, born: smooth(REX.from, REX.from + 24, lead) };
  }

  chase(t, mode) {
    if (!this.rex) return;
    const { s, born } = this.rexAt(t);
    const { root } = this.rex;
    root.visible = born > 0 && (mode === "race" || mode === "bullet" || mode === "photo" || mode === "headon");
    if (!root.visible) return;
    const off = RAIL_OUT / 2, p = trackXZ(s, off), standing = s >= REX.until;
    const phase = poseRex(this.rex, { time: this.time, born, standing });
    root.position.set(p.x, 0, p.z);
    root.rotation.y = headingAngle(s);
    // cada pisada levanta tierra
    if (!standing && phase % 0.5 < 0.07) this.emitDirt(s + 1, off + (phase < 0.5 ? 1.5 : -1.5), 26);
  }

  // planos propios de la pista loca: el rizo mientras haya gente, el aro al cruzarlo
  setPiece(t) {
    if (this.view === "pov") return null;
    const { from, length } = COURSE.loop;
    const running = this.race.horses.filter((h) => !(h.collapse && t > h.collapse.t)).map((h) => posAt(h, t) - NOSE).sort((a, b) => b - a);
    const lead = running[0], pack = running[Math.floor(running.length * 0.7)];
    if (lead > from - 16 && pack < from + length) return "loop";
    if (this.view !== "auto" && this.view !== "tv") return null;
    const { at } = COURSE.ring;
    if (lead > at - 16 && lead < at + 17) return "ring";
    return lead > REX.from + 8 && lead < REX.from + 100 ? "rex" : null;
  }

  zoomLens(k) {
    const fov = this.baseFov * k;
    if (this.camera.fov === fov) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  photoFinish() {
    return this.sharp(() => renderPhotoFinish(this.renderer, this.race, this.horses, (i, t) => this.offsetOf(i, t), this.H));
  }

  portrait(i, backdrop) { return this.sharp(() => renderPortrait(this.renderer, this.horses[i], backdrop)); }

  liftOf(i, t) { return this.antics?.effect(i, t).lift ?? 0; }

  podiumCamera(dt) {
    this.podiumT += dt;
    this.drones.update(dt);
    this.trophy.rotation.y = this.podiumT * 1.3;
    const P = this.podium.position;
    // frente del podio: hacia la recta (+z local)
    const base = this.podium.rotation.y;
    const ang = base + 0.5 * Math.sin(this.podiumT * 0.22) + 0.15;
    const r = 22 - Math.min(3, this.podiumT * 0.6);
    // +z local del podio en el mundo es (sin θ, cos θ)
    this.camera.position.set(P.x + Math.sin(ang) * r, 5.4, P.z + Math.cos(ang) * r);
    this.camLook = new V3(P.x, 4.5, P.z); // algo alto: arriba escriben los drones
    this.camera.lookAt(this.camLook);
    this.drones.face(P, ang);
    if (this.podiumShift > 0) this.camera.setViewOffset(this.W, this.H, this.W * this.podiumShift, 0, this.W, this.H);
    else this.camera.clearViewOffset();
  }

  /** order: quiénes suben; por defecto, los tres primeros de la carrera. */
  startPodium(order = this.race.order) {
    this.podiumOrder = order.slice(0, 3);
    this.podiumOn = true;
    this.podiumT = 0;
    const P = this.podium.position;
    this.confData.forEach((d) => {
      d.x = P.x + (Math.random() - 0.5) * 12; d.y = 8 + Math.random() * 10; d.z = P.z + (Math.random() - 0.5) * 8;
      d.vx = (Math.random() - 0.5) * 0.6; d.vy = -(0.8 + Math.random() * 0.9); d.vz = (Math.random() - 0.5) * 0.6;
      d.r = Math.random() * TAU; d.w = 2 + Math.random() * 6;
    });
    this.confetti.count = this.confData.length;
    this.placeRainbow();
    this.launchDrones(this.race.horses[this.podiumOrder[0]]);
  }

  // detrás del podio y en lo alto, de cara a la cámara de la premiación
  launchDrones(winner) {
    const icon = MOUNTS[resolveMounts(this.race)[winner.idx]]?.icon ?? "🏆";
    this.drones.launch({ name: winner.name, message: this.stakeMessage, icon, height: 10.2 });
  }

  // detrás del podio, visto desde la cámara de la premiación
  placeRainbow() {
    const P = this.podium.position, base = this.podium.rotation.y + 0.15;
    this.rainbow.group.position.set(P.x - Math.sin(base) * 190, -18, P.z - Math.cos(base) * 190);
    this.rainbow.group.rotation.y = base;
  }

  // Al premiar bajan las luces para que se vea el show de drones.
  houseLights() {
    const k = this.podiumOn ? smooth(0.2, 2, this.podiumT) : 0;
    this.renderer.toneMappingExposure = this.exposure * (1 - k * (this.hour === "night" ? 0.15 : 0.5));
  }

  // Si llovió, al premiar escampa, vuelve el sol y sale el arcoíris (de noche, apenas un reflejo de luna).
  clearSky() {
    const { def } = this.world;
    const rained = this.isRain && !def.weather && !def.stars;
    const k = rained && this.podiumOn ? smooth(0.4, 3.2, this.podiumT) : 0;
    this.rainbow.show(k * (this.hour === "night" ? 0.3 : 1));
    this.rain.material.opacity = 0.45 * (1 - k);
    if (rained) this.sun.intensity = this.rainSun * (1 + k * 0.9);
  }

  stopPodium() {
    this.trophy.visible = false;
    this.podiumOn = false; this.podiumShift = 0; this.confetti.count = 0;
    this.showIdx = null; this.showcase.visible = false;
    this.drones.clear();
    this.camera.clearViewOffset();
    for (const H of this.horses) H.root.visible = true;
  }

  // ---- partículas --------------------------------------------------------------
  // terrones que saltan bajo una pisada gigante
  emitDirt(s, off, count) {
    const p = trackXZ(s, off), f = railFrame(s);
    for (let j = 0; j < count && this.particles.length < MAX_PARTICLES - 8; j++) {
      const lat = (Math.random() - 0.5) * 9, fw = (Math.random() - 0.3) * 8;
      this.particles.push({ x: p.x, z: p.z, y: 0.1, vx: f.hx * fw + f.nx * lat, vz: f.hz * fw + f.nz * lat, vy: 3 + Math.random() * 6, life: 1, c: Math.random() < 0.6 ? "#3f5a22" : "#5b4a2c", s: 0.14 + Math.random() * 0.2, r: Math.random() * TAU });
    }
  }

  updateParticles(t, dt, rain) {
    const race = this.race;
    const clods = this.world.def.clods;
    race.horses.forEach((h, i) => {
      const v = speedAt(h, t);
      this.phases[i] += (dt * v) / 6.8;
      const prev = this.lastPhase[i], cur = this.phases[i];
      if (v > 6 && !(this.stunts && warp(posAt(h, t) - 2.4).y > 0.2) && Math.floor(prev * 2) !== Math.floor(cur * 2) && this.particles.length < MAX_PARTICLES - 8) {
        const sAt = posAt(h, t) - 2.4;
        const p = trackXZ(sAt, this.offsetOf(i, t));
        const f = railFrame(sAt);
        const trail = this.horses[i].trail;
        const k = trail ? 7 : rain ? 5 : 3;
        for (let j = 0; j < k; j++) {
          const fw = v * (0.05 + Math.random() * 0.25) * (Math.random() < 0.5 ? 1 : 0.4);
          const lat = (Math.random() - 0.5) * 1.2;
          this.particles.push({
            x: p.x + f.nx * (Math.random() - 0.5) * 0.4, z: p.z + f.nz * (Math.random() - 0.5) * 0.4, y: 0.05,
            vx: f.hx * fw + f.nx * lat, vz: f.hz * fw + f.nz * lat, vy: 1.2 + Math.random() * 2.6, life: 1,
            c: trail ? trail[(Math.random() * trail.length) | 0] : clods ? clods[j % clods.length] : rain ? (Math.random() < 0.7 ? "#3b2a1a" : "#5a4128") : (Math.random() < 0.6 ? "#3f5a22" : "#5b4a2c"),
            s: 0.05 + Math.random() * 0.07, r: Math.random() * TAU,
          });
        }
      }
      this.lastPhase[i] = cur;
    });
    for (const p of this.particles) {
      p.vy -= 9.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += dt * 6;
      if (p.y < 0.02) { p.y = 0.02; p.vy = 0; p.vz *= 0.8; p.life -= dt * 2.5; p.vx *= 0.8; }
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  // ---- dibujo ------------------------------------------------------------------
  draw(t, opts) {
    const race = this.race;
    const pre = opts.mode === "pre";
    const dtReal = opts.dtReal || 0.016;
    this.time += dtReal;
    this.clearSky();
    this.houseLights();
    const podium = this.podiumOn;
    const top = podium ? this.podiumOrder : [];

    race.horses.forEach((h, i) => {
      const H = this.horses[i];
      if (podium) {
        const place = top.indexOf(i);
        H.root.visible = place >= 0;
        if (place < 0) return;
        const spot = this.podiumSpots[place];
        H.root.scale.setScalar(1);
        H.root.position.copy(new V3(spot.x - 0.2, spot.h, 0).applyMatrix4(this.podium.matrixWorld));
        H.root.rotation.set(0, this.podium.rotation.y, 0);
        poseHorse(H, {
          phase: 0, run: 0, time: this.time, headDrop: 0.06 * Math.sin(this.time * 1.4 + place),
          celebrate: place === 0 ? smooth(0.3, 1.2, this.podiumT) : 0,
        });
        return;
      }
      if (this.showIdx != null) {
        H.root.visible = i === this.showIdx;
        if (!H.root.visible) return;
        const P = this.showcase.position;
        H.root.position.set(P.x, 0.36, P.z);
        H.root.rotation.set(0, 0, 0);
        H.root.rotation.y = this.showAngle - Math.PI / 2 + 0.72 - this.showT * 0.45; // de tres cuartos, mirando a cámara
        poseHorse(H, {
          phase: this.time * 0.9, run: 0.16, time: this.time, headDrop: 0.05 * Math.sin(this.time * 2),
          celebrate: smooth(0.15, 0.5, this.showT),
        });
        return;
      }
      const x = pre ? 0 : posAt(h, t);
      const v = pre ? 0 : speedAt(h, t);
      let run = Math.min(1, v / 9);
      let pitch = 0, headDrop = 0, slump = 0;
      if (h.stumbleT != null) {
        const b = Math.exp(-(((t - h.stumbleT) / 0.28) ** 2));
        pitch = 0.16 * b; headDrop = 0.35 * b;
      }
      if (h.collapse && t > h.collapse.t) {
        const k = smooth(0, 1.4, t - h.collapse.t);
        headDrop = 0.55 * k; slump = k; pitch = -0.04 * k;
      }
      if (pre) { run = 0; headDrop = 0.06 * Math.sin(this.time * 1.4 + h.lane); }
      const drive = pre || h.collapse ? 0 : smooth(DISTANCE - 230, DISTANCE - 90, x) * (1 - smooth(DISTANCE + 2, DISTANCE + 25, x));
      const sBody = x - NOSE;
      const off = pre ? laneOffset(h.lane) : this.offsetOf(i, t);
      const stunt = this.stunts && !pre ? warp(sBody) : null;
      const p = trackXZ(sBody + (stunt?.ds ?? 0), off + (stunt?.side ?? 0));
      const fx = !pre && this.antics ? this.antics.effect(i, t) : null;
      const hop = (WORLDS[this.world.def.key].bounce ?? 0) * run * Math.max(0, Math.sin(TAU * (this.phases[i] ?? 0)));
      H.root.position.set(p.x, hop + (stunt?.y ?? 0), p.z);
      H.root.rotation.order = "YZX"; // primero el rumbo, después la inclinación
      H.root.rotation.x = 0;
      H.root.rotation.z = 0;
      const yaw = pre ? 0 : Math.atan2(this.lanes.drift(i, t), Math.max(4, v)) * 0.9;
      H.root.rotation.y = headingAngle(sBody) - yaw;
      if (stunt && (stunt.y > 0 || stunt.loop)) alignTo(H.root, sBody, off);
      poseHorse(H, { phase: this.phases[i] ?? 0, run, pitch, headDrop, slump, drive, time: this.time });
      H.root.scale.setScalar(fx?.scale ?? 1);
      if (fx) {
        H.root.position.y += fx.lift;
        H.root.rotation.y += fx.yaw;
        H.pivot.rotation.z += fx.roll - fx.pitch;
      }
    });

    this.antics?.update(pre || podium || this.showIdx != null ? -1 : t, this.time);

    // partidor
    this.gateK = pre ? 0 : Math.min(1, this.gateK + dtReal * 4);
    const open = 1 - (1 - this.gateK) ** 3;
    for (const d of this.doors) d.rotation.y = d.userData.side * -1.65 * open;

    // terrones
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new V3(), P = new V3(), C = new THREE.Color(), E = new THREE.Euler();
    const n = podium ? 0 : Math.min(MAX_PARTICLES, this.particles.length);
    for (let i = 0; i < n; i++) {
      const p = this.particles[i];
      const s = p.s * Math.min(1, p.life * 1.5);
      Q.setFromEuler(E.set(p.r, p.r * 0.7, 0));
      this.clods.setMatrixAt(i, M.compose(P.set(p.x, p.y, p.z), Q, S.set(s, s, s)));
      this.clods.setColorAt(i, C.set(p.c));
    }
    this.clods.count = n;
    this.clods.instanceMatrix.needsUpdate = true;
    if (this.clods.instanceColor) this.clods.instanceColor.needsUpdate = true;

    // papel picado
    if (podium) {
      for (let i = 0; i < this.confData.length; i++) {
        const d = this.confData[i];
        d.y += d.vy * dtReal; d.x += (d.vx + Math.sin(this.time * d.w + i) * 0.4) * dtReal; d.z += d.vz * dtReal; d.r += d.w * dtReal;
        if (d.y < 0.05) { d.y = 0.05; d.vy = 0; d.vx = d.vz = 0; d.w = 0; }
        Q.setFromEuler(E.set(d.r, d.r * 0.6, d.r * 0.3));
        this.confetti.setMatrixAt(i, M.compose(P.set(d.x, d.y, d.z), Q, S.set(1, 1, 1)));
      }
      this.confetti.instanceMatrix.needsUpdate = true;
    }

    // lluvia alrededor de la cámara
    this.world.api.update?.(this.time, dtReal, this.camLook, this.isRain);
    if (this.isRain && !this.world.def.weather) {
      this.rain.visible = !opts.photo;
      if (!opts.photo) {
        const pos = this.rain.geometry.attributes.position;
        const cx = this.camLook.x, cz = this.camLook.z;
        this.rainData.forEach((r, i) => {
          r.y -= 22 * dtReal; r.x -= 5 * dtReal;
          if (r.y < 0) { r.y = 22 + Math.random() * 2; r.x = (Math.random() - 0.5) * 80; }
          const X = cx + r.x, Z = cz + r.z;
          pos.setXYZ(i * 2, X, r.y, Z);
          pos.setXYZ(i * 2 + 1, X + 0.12, r.y + 0.55, Z);
        });
        pos.needsUpdate = true;
      }
    }

    this.rideAlong();
    this.updateCrowd(this.time);
    this.updateFans(t, opts.mode === "pre");
    if (this.stunts) this.course.update(this.time);
    this.chase(t, opts.mode);
    this.fireworks.update(opts.photo ? 0 : dtReal);
    this.waveFlags(this.time);
    this.photoPlane.visible = !!opts.photo;
    this.canvas.style.filter = opts.photo ? "grayscale(1) contrast(1.35) brightness(1.05)" : this.look?.filter ?? "";

    const L = this.camLook;
    this.sun.position.set(L.x + this.sunDir.x * 70, this.sunDir.y * 70, L.z + this.sunDir.z * 70);
    this.sun.target.position.set(L.x, 0, L.z);
    this.fill.position.copy(this.camera.position);
    this.fill.target.position.copy(L);

    // la foto de llegada no se gira
    const restore = opts.photo ? null : this.peek.apply(this.camera, this.camLook, !!this.pov, dtReal);
    this.glow.render(dtReal, opts.calm);
    this.drawOverlay(t, opts);
    if (!opts.photo) this.look?.paint?.(this.octx, this.W, this.H, this.time);
    restore?.();
  }

  drawOverlay(t, opts) {
    const ctx = this.octx, { W, H } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    if (this.podiumOn) { this.drawPodiumLabels(); return; }
    if (this.showIdx != null) return;
    if (this.labels && !opts.photo && !opts.noLabels) this.drawLabels(t, opts);
    if (this.pov) {
      const rider = this.race.horses[this.pov.idx];
      const sx = W < 600 ? W * 0.68 : W / 2, sy = Math.max(70, H * 0.17);
      this.pill(sx, sy, rider, `Montado en ${rider.name}`, 1.15);
      this.medallion(sx, sy - 26, rider, 17);
    }
    if (opts.photo) {
      ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, W - 6, H - 6);
    }
    if (opts.mode !== "pre" && !opts.photo && !opts.hideMap) this.drawMiniMap(t);
  }

  project(p) {
    const v = p.clone().project(this.camera);
    if (v.z > 1 || v.x < -1.1 || v.x > 1.1 || v.y < -1.1 || v.y > 1.1) return null;
    return { x: (v.x + 1) / 2 * this.W, y: (1 - v.y) / 2 * this.H };
  }

  // Cartel de un competidor: su mandil con el número y, al lado, el nombre.
  // Devuelve las medidas para poder repartirlos sin encimarse.
  pillSize(h, text, scale = 1) {
    const ctx = this.octx;
    const fs = Math.round(12 * scale), hgt = Math.round(fs * 1.75), cloth = Math.round(fs * 1.9);
    ctx.font = `600 ${fs}px "Chakra Petch", system-ui, sans-serif`;
    return { fs, hgt, cloth, w: text ? cloth + ctx.measureText(text).width + fs : cloth };
  }

  // (sx, sy): centro del borde inferior
  pill(sx, sy, h, text, scale = 1) {
    const ctx = this.octx;
    const { fs, hgt, cloth, w } = this.pillSize(h, text, scale);
    const x0 = Math.round(sx - w / 2), y0 = Math.round(sy - hgt), cut = Math.round(fs * 0.55);
    ctx.textBaseline = "middle";
    if (text) {
      ctx.fillStyle = this.theme?.bg ?? "#0d2018";
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.lineTo(x0 + w, y0); ctx.lineTo(x0 + w, y0 + hgt - cut);
      ctx.lineTo(x0 + w - cut, y0 + hgt); ctx.lineTo(x0, y0 + hgt); ctx.fill();
      ctx.fillStyle = this.theme?.text ?? "#f7f2e4"; ctx.textAlign = "left";
      ctx.fillText(text, x0 + cloth + fs * 0.45, y0 + hgt / 2 + 1);
    }
    ctx.fillStyle = h.cloth[0];
    ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.lineTo(x0 + cloth, y0); ctx.lineTo(x0 + cloth, y0 + hgt * 0.68);
    ctx.lineTo(x0 + cloth * 0.76, y0 + hgt); ctx.lineTo(x0, y0 + hgt); ctx.fill();
    ctx.fillStyle = h.cloth[1]; ctx.textAlign = "center";
    ctx.font = `700 ${Math.round(fs * 1.08)}px "Chakra Petch", system-ui, sans-serif`;
    ctx.fillText(String(h.num), x0 + cloth / 2, y0 + hgt / 2);
  }

  // la foto del participante, si puso una, en un medallón sobre su nombre
  medallion(sx, bottom, h, radius) {
    const face = faceImage(h.name);
    if (!face) return;
    const ctx = this.octx, cy = bottom - radius;
    ctx.save();
    ctx.beginPath(); ctx.arc(sx, cy, radius, 0, TAU); ctx.clip();
    ctx.drawImage(face, sx - radius, cy - radius, radius * 2, radius * 2);
    ctx.restore();
    ctx.lineWidth = Math.max(2, radius * 0.14); ctx.strokeStyle = h.cloth[0];
    ctx.beginPath(); ctx.arc(sx, cy, radius, 0, TAU); ctx.stroke();
  }

  drawLabels(t, opts) {
    const race = this.race;
    const items = [];
    race.horses.forEach((h, i) => {
      if (i === this.pov?.idx || (h.collapse && t > h.collapse.t + 2)) return;
      const x = opts.mode === "pre" ? 0 : posAt(h, t);
      const off = opts.mode === "pre" ? laneOffset(h.lane) : this.offsetOf(i, t);
      const lift = opts.mode === "pre" || !this.antics ? 0 : this.antics.effect(i, t).lift;
      const over = this.stunts && opts.mode !== "pre" ? this.horses[i].root.localToWorld(new V3(0.35, 2.75, 0)) : null;
      const s = this.project(over ?? world(x - NOSE + 0.35, off, 2.75 + lift));
      if (!s) return;
      items.push({ h, ...s, dist: this.camera.position.distanceTo(this.horses[i].root.position) });
    });
    // los más cercanos eligen sitio primero; el resto sube, y si no cabe queda solo el mandil
    items.sort((a, b) => a.dist - b.dist);
    const taken = [...this.reserved];
    const free = (box) => !taken.some((o) => box.x0 < o.x1 && box.x1 > o.x0 && box.y0 < o.y1 && box.y1 > o.y0);
    const placed = items.map((it) => {
      const scale = Math.max(0.8, Math.min(1.15, 22 / it.dist));
      for (const text of [it.h.name, ""]) {
        const { w, hgt } = this.pillSize(it.h, text, scale);
        const cx = Math.max(w / 2 + 4, Math.min(this.W - w / 2 - 4, it.x)); // sin salirse por los lados
        for (let level = 0; level < (text ? 3 : 5); level++) {
          const y = it.y - level * (hgt + 3);
          const box = { x0: cx - w / 2 - 2, x1: cx + w / 2 + 2, y0: y - hgt - 1, y1: y + 1 };
          if (!free(box)) continue;
          taken.push(box);
          return { ...it, cx, text, scale, top: y, level };
        }
      }
      return null;
    }).filter(Boolean);
    const ctx = this.octx;
    for (const it of placed.reverse()) {
      if (it.level) { // una línea hasta su dueño
        ctx.strokeStyle = it.h.cloth[0]; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(it.cx, it.top); ctx.lineTo(it.x, it.y); ctx.stroke();
      }
      this.pill(it.cx, it.top, it.h, it.text, it.scale);
      if (!it.level) this.medallion(it.cx, it.top - Math.round(22 * it.scale), it.h, 15 * it.scale);
    }
  }

  drawPodiumLabels() {
    const race = this.race;
    this.podiumOrder.forEach((idx, place) => {
      const spot = this.podiumSpots[place];
      const s = this.project(new V3(spot.x, spot.h + 3.1, 0).applyMatrix4(this.podium.matrixWorld));
      if (s) this.pill(s.x, s.y, race.horses[idx], `${place + 1}° ${race.horses[idx].name}`, place === 0 ? 1.35 : 1.1);
      if (s) this.medallion(s.x, s.y - 34, race.horses[idx], place === 0 ? 42 : 30); // en el podio, en grande
    });
  }

  drawMiniMap(t) {
    const ctx = this.octx, { W } = this;
    const race = this.race, mm = this.mm;
    const bw = Math.min(210, W * 0.26), bh = bw * ((mm.z1 - mm.z0) / (mm.x1 - mm.x0)) + 4;
    const x0 = W - bw - 12, y0 = 12, cut = 12;
    const sx = (x) => x0 + 10 + ((x - mm.x0) / (mm.x1 - mm.x0)) * (bw - 20);
    const sy = (z) => y0 + 10 + ((z - mm.z0) / (mm.z1 - mm.z0)) * (bh - 20);
    ctx.fillStyle = this.theme?.bg ?? "#0d2018";
    ctx.beginPath();
    ctx.moveTo(x0 + cut, y0); ctx.lineTo(x0 + bw, y0); ctx.lineTo(x0 + bw, y0 + bh - cut);
    ctx.lineTo(x0 + bw - cut, y0 + bh); ctx.lineTo(x0, y0 + bh); ctx.lineTo(x0, y0 + cut); ctx.fill();
    ctx.strokeStyle = "rgba(247,242,228,0.45)"; ctx.lineWidth = 5; ctx.lineJoin = "round";
    ctx.beginPath(); mm.pts.forEach((p, i) => (i ? ctx.lineTo(sx(p.x), sy(p.z)) : ctx.moveTo(sx(p.x), sy(p.z)))); ctx.closePath(); ctx.stroke();
    const f = trackXZ(DISTANCE, -3), f2 = trackXZ(DISTANCE, RAIL_OUT + 3);
    ctx.strokeStyle = this.theme?.accent ?? "#ffc93c"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx(f.x), sy(f.z)); ctx.lineTo(sx(f2.x), sy(f2.z)); ctx.stroke();
    const sorted = race.horses.slice().sort((a, b) => posAt(a, t) - posAt(b, t));
    sorted.forEach((h, i) => {
      const p = trackXZ(Math.min(posAt(h, t), DISTANCE + 60), RAIL_OUT / 2);
      const x = sx(p.x), y = sy(p.z), r = i === sorted.length - 1 ? 6.5 : 4.5; // el puntero, más grande
      ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
      ctx.fillStyle = h.cloth[0]; ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 1; ctx.stroke();
    });
  }
}
