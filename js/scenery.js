// Paisaje alrededor del óvalo: cordillera, arboledas, macizos de flores y banderas.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { DISTANCE } from "./race.js";
import { LOOP, CENTER, RAIL_OUT, trackXZ } from "./track.js";
import { mulberry32 } from "./rng.js";

const TAU = Math.PI * 2;
const V3 = THREE.Vector3;
const UP = new V3(0, 1, 0);

// ruido periódico en el ángulo: suma de senos con fases al azar
function ringNoise(rnd, freqs) {
  const waves = freqs.map(([f, a]) => ({ f, a, ph: rnd() * TAU }));
  return (angle) => waves.reduce((sum, w) => sum + w.a * Math.sin(angle * w.f + w.ph), 0);
}

// Cordillera como anillo de malla: faldas, cuerpo y filo, con nieve sobre cierta altura.
function mountainRing(rnd, { radius, depth, height, snowLine, low, rock, snow }) {
  const SEG = 420, ROWS = 7;
  const ridge = ringNoise(rnd, [[3, 0.22], [7, 0.2], [13, 0.14], [29, 0.09], [61, 0.05]]);
  const rough = ringNoise(rnd, [[41, 0.5], [97, 0.3], [173, 0.2]]);
  const pos = [], col = [], idx = [];
  const cLow = new THREE.Color(low), cRock = new THREE.Color(rock), cSnow = new THREE.Color(snow), c = new THREE.Color();
  for (let i = 0; i <= SEG; i++) {
    const a = (i / SEG) * TAU;
    // la parte alta queda detrás del césped interior, como la cordillera vista desde la tribuna
    const tall = 0.55 + 0.45 * Math.max(0, Math.sin(a) + 0.35);
    const peak = height * tall * Math.max(0.25, 0.75 + ridge(a) + Math.abs(rough(a)) * 0.12);
    for (let j = 0; j < ROWS; j++) {
      const u = j / (ROWS - 1);
      const jag = j > 0 && j < ROWS - 1 ? rough(a * (1 + j * 0.13) + j) : 0;
      const r = radius + depth * u + jag * depth * 0.1;
      const y = Math.max(0, peak * Math.pow(u, 1.35) * (1 + jag * 0.16)) - 4;
      pos.push(CENTER.x + Math.cos(a) * r, y, CENTER.z - Math.sin(a) * r);
      const h = y / height;
      const line = snowLine + jag * 0.09;
      if (h > line) c.copy(cSnow);
      else c.copy(cLow).lerp(cRock, Math.min(1, h / line + jag * 0.15));
      col.push(c.r, c.g, c.b);
      if (i < SEG && j < ROWS - 1) {
        const k = i * ROWS + j;
        idx.push(k, k + ROWS, k + 1, k + 1, k + ROWS, k + ROWS + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  g.dispose();
  flat.computeVertexNormals();
  return flat;
}

const CORDILLERA = [
  { radius: 1500, depth: 420, height: 430, snowLine: 0.55, low: "#7b8da6", rock: "#8c93a6", snow: "#f4f6fb" },
  { radius: 1120, depth: 260, height: 170, snowLine: 2, low: "#5f7a55", rock: "#8b8473", snow: "#ffffff" },
];

export function buildMountains(scene, layers = CORDILLERA) {
  const rnd = mulberry32(48271);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, fog: false, side: THREE.DoubleSide });
  for (const layer of layers) scene.add(new THREE.Mesh(mountainRing(rnd, layer), material));
  return material;
}

// Copa de árbol: esfera deformada con el interior más oscuro que la cima.
function crownGeometry(rnd, detail, lumps) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position, colors = [], v = new V3();
  const bumps = Array.from({ length: 9 }, () => new V3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize());
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const bulge = bumps.reduce((m, b) => Math.max(m, Math.pow(Math.max(0, v.dot(b)), 6)), 0);
    v.multiplyScalar(1 - lumps * 0.5 + bulge * lumps);
    p.setXYZ(i, v.x, v.y, v.z);
    const shade = 0.55 + 0.5 * Math.max(0, Math.min(1, v.y * 0.6 + 0.55));
    colors.push(shade, shade, shade);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

// Copa redonda hecha de varios copos: la silueta deja de ser una pelota.
function clusterGeometry(rnd) {
  const lobes = [[0, 0.06, 0, 0.74], [0.56, -0.2, 0.1, 0.5], [-0.52, -0.14, -0.2, 0.54], [0.06, -0.2, -0.55, 0.46], [-0.12, -0.24, 0.55, 0.48], [0.1, 0.56, 0.04, 0.48]];
  const pos = [], normals = [], colors = [];
  for (const [x, y, z, r] of lobes) {
    const lobe = crownGeometry(rnd, 1, 0.3).scale(r, r, r).translate(x, y, z);
    const p = lobe.attributes.position;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(...lobe.attributes.normal.array.slice(i * 3, i * 3 + 3));
      const shade = 0.5 + 0.58 * Math.max(0, Math.min(1, (p.getY(i) + 0.55) / 1.45));
      colors.push(shade, shade, shade);
    }
    lobe.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return g;
}

// mata de pasto: tres hojas finas abiertas en abanico
function tuftGeometry() {
  const pos = [];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU, c = Math.cos(a), s = Math.sin(a), lean = 0.3 + (k % 2) * 0.2, h = 1 - (k % 3) * 0.18;
    pos.push(c * 0.1 - s * 0.07, 0, s * 0.1 + c * 0.07, c * 0.1 + s * 0.07, 0, s * 0.1 - c * 0.07, c * lean, h, s * lean);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, () => [0, 1, 0]).flat(), 3));
  return g;
}

/** Matas de pasto a los dos lados de la pista, para que el borde no se vea liso. */
export function buildGrass(parent, tones = ["#6fa040", "#86b04a", "#5b8c36", "#9cba58"]) {
  const rnd = mulberry32(907);
  const items = [];
  const bands = [[RAIL_OUT + 0.6, 6, 7000], [-7.5, 4.6, 6000]];
  for (const [from, width, count] of bands) {
    for (let i = 0; i < count; i++) {
      const s = rnd() * LOOP, off = from + rnd() * width;
      const p = trackXZ(s, off);
      const size = 0.32 + rnd() * rnd() * 0.55;
      items.push({ x: p.x, z: p.z, sx: size * 1.2, sy: size, turn: rnd() * TAU, color: tones[Math.floor(rnd() * tones.length)] });
    }
  }
  const material = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide });
  return instances(parent, tuftGeometry(), material, items, false);
}

// alto del tronco, centro y escala de la copa, por unidad de tamaño
const SPECIES = [
  { name: "round", trunk: 0.9, y: 1.45, sx: 1.05, sy: 0.95, colors: ["#3f7a32", "#55903a", "#356b30", "#6a9a3c"] },
  { name: "poplar", trunk: 0.7, y: 2.3, sx: 0.48, sy: 2.0, colors: ["#4f8438", "#679a3f", "#8fae45"] },
  { name: "pine", trunk: 0.7, y: 1.85, sx: 0.85, sy: 1.6, colors: ["#24523a", "#2c6040", "#1f4a33"] },
];

export function buildTrees(scene, palette = {}) {
  const rnd = mulberry32(11);
  const species = SPECIES.map((sp, i) => ({ ...sp, colors: palette.colors?.[i] ?? sp.colors }));
  const spots = scatter(rnd, palette.count ?? 620).map((spot) => {
    // afuera, los álamos forman cortinas; adentro solo árboles bajos sueltos
    const row = Math.sin(spot.s * 0.021) > 0.55;
    const kind = spot.inside ? 0 : row && spot.off > RAIL_OUT + 40 ? 1 : rnd() < 0.34 ? 2 : 0;
    return { ...spot, kind, size: (spot.inside ? 1.1 : 1.7) + rnd() * 1.7 };
  });

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new V3(), P = new V3(), C = new THREE.Color();
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.24, 1, 6), new THREE.MeshStandardMaterial({ color: "#4a3626", roughness: 1 }), spots.length);
  spots.forEach((t, i) => {
    const h = species[t.kind].trunk * t.size;
    trunks.setMatrixAt(i, M.compose(P.set(t.x, h / 2, t.z), Q.identity(), S.set(0.75, h, 0.75)));
  });
  scene.add(trunks);

  const geos = [clusterGeometry(rnd), crownGeometry(rnd, 2, 0.16), pineGeometry()];
  const leaves = new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, flatShading: true });
  species.forEach((sp, kind) => {
    const list = spots.filter((t) => t.kind === kind);
    const crowns = new THREE.InstancedMesh(geos[kind], leaves, list.length);
    list.forEach((t, i) => {
      Q.setFromAxisAngle(UP, t.turn);
      crowns.setMatrixAt(i, M.compose(P.set(t.x, sp.y * t.size, t.z), Q, S.set(sp.sx * t.size, sp.sy * t.size * (0.85 + t.shade * 0.3), sp.sx * t.size)));
      crowns.setColorAt(i, C.set(sp.colors[Math.floor(t.shade * sp.colors.length)]));
    });
    crowns.castShadow = true;
    scene.add(crowns);
  });
}

// zonas que deben quedar despejadas: tribuna, laguna y podio
const STAND_FROM = DISTANCE - 250, STAND_TO = DISTANCE + 75;
export const LAKE = { x: CENTER.x - 40, z: CENTER.z, rx: 62, rz: 22 };
const PODIUM_SPOT = trackXZ(DISTANCE + 14, -32);
function blocked(s, off, x, z) {
  if (off >= 0) return s > STAND_FROM && s < STAND_TO && off < RAIL_OUT + 75;
  return ((x - LAKE.x) / (LAKE.rx + 12)) ** 2 + ((z - LAKE.z) / (LAKE.rz + 10)) ** 2 < 1
    || Math.hypot(x - PODIUM_SPOT.x, z - PODIUM_SPOT.z) < 30
    || (Math.abs(x + 22) < 20 && Math.abs(z + 50) < 14); // pantalla gigante
}

/** Lugares al azar (deterministas) para sembrar objetos fuera de la pista. */
export function scatter(rnd, count, { insideShare = 0.14, near = 26, reach = 170 } = {}) {
  const spots = [];
  let guard = 0;
  while (spots.length < count && guard++ < count * 50) {
    const s = rnd() * LOOP;
    const inside = rnd() < insideShare;
    const off = inside ? -8 - rnd() * 52 : RAIL_OUT + near + rnd() * reach;
    const p = trackXZ(s, off);
    if (blocked(s, off, p.x, p.z)) continue;
    spots.push({ s, off, inside, x: p.x, z: p.z, shade: rnd(), turn: rnd() * TAU });
  }
  return spots;
}

/** InstancedMesh a partir de una lista de {x, y, z, sx, sy, sz, turn, color}. */
export function instances(parent, geometry, material, items, shadows = true) {
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new V3(), P = new V3(), C = new THREE.Color();
  items.forEach((it, i) => {
    Q.setFromAxisAngle(UP, it.turn ?? 0);
    const sx = it.sx ?? 1;
    mesh.setMatrixAt(i, M.compose(P.set(it.x, it.y ?? 0, it.z), Q, S.set(sx, it.sy ?? sx, it.sz ?? sx)));
    if (it.color) mesh.setColorAt(i, C.set(it.color));
  });
  mesh.castShadow = shadows;
  parent.add(mesh);
  return mesh;
}

// pino: tres conos encimados, en una sola geometría
export function pineGeometry() {
  const tiers = [[1, 0.9, -0.45], [0.78, 0.8, 0.05], [0.52, 0.75, 0.55]];
  const pos = [], colors = [];
  for (const [r, h, y] of tiers) {
    const c = new THREE.ConeGeometry(r, h, 8).translate(0, y, 0).toNonIndexed();
    const p = c.attributes.position;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      const shade = 0.6 + 0.45 * Math.max(0, Math.min(1, (p.getY(i) - y) / h + 0.5));
      colors.push(shade, shade, shade);
    }
    c.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

// macizos de flores en el césped interior, junto al seto de la baranda
export function buildFlowerBeds(scene, tones = ["#e5484d", "#f4c542", "#f7f3e8", "#b86adf", "#ff8a3d"], leaf = "#3f7a32") {
  const rnd = mulberry32(2024);
  const beds = 26, per = 70;
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), beds * per);
  const M = new THREE.Matrix4(), C = new THREE.Color();
  for (let b = 0; b < beds; b++) {
    const s0 = (b + 0.3) * (LOOP / beds);
    const tone = tones[b % tones.length];
    for (let i = 0; i < per; i++) {
      const u = rnd() * 2 - 1, v = rnd() * 2 - 1;
      const p = trackXZ(s0 + u * 6, -5.2 + v * 1.3 * Math.sqrt(1 - u * u));
      flowers.setMatrixAt(b * per + i, M.makeTranslation(p.x, 0.12 + rnd() * 0.14, p.z));
      flowers.setColorAt(b * per + i, C.set(rnd() < 0.82 ? tone : leaf));
    }
  }
  scene.add(flowers);
}

/** Banderas que ondean sobre el techo de la tribuna. Devuelve la función que las anima. */
export function buildFlags(parent, { from, to, y, z, step = 22 }) {
  const tones = ["#b0182a", "#c9a54b", "#1d4cb8", "#f2efe6", "#1c7f37"];
  const pole = new THREE.MeshStandardMaterial({ color: "#d9d4c2", roughness: 0.5 });
  const flags = [];
  let i = 0;
  for (let x = from; x <= to; x += step, i++) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.2, 6), pole);
    rod.position.set(x, y + 1.6, z);
    const geo = new THREE.PlaneGeometry(2.6, 1.4, 10, 1).translate(1.3, 0, 0);
    const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: tones[i % tones.length], roughness: 0.8, side: THREE.DoubleSide }));
    cloth.position.set(x, y + 2.45, z);
    parent.add(rod, cloth);
    flags.push({ geo, base: geo.attributes.position.array.slice(), ph: i * 1.7 });
  }
  return (time) => {
    for (const f of flags) {
      const p = f.geo.attributes.position;
      for (let v = 0; v < p.count; v++) {
        const x = f.base[v * 3];
        p.setZ(v, Math.sin(x * 2.4 - time * 6 + f.ph) * 0.14 * x);
      }
      p.needsUpdate = true;
    }
  };
}
