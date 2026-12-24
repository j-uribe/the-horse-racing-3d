// Montura y jinete en 3D, armados con primitivas (sin modelos externos).
// Coordenadas locales en metros: x hacia adelante, y hacia arriba, suelo en y = 0.
// La nariz queda en x ≈ NOSE. Los cuerpos de cada especie están en mounts.js.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { MOUNTS } from "./mounts.js";
import { std, mesh, blob, capsule, group, SHARED_MATS, SKIN, BLACK, PANTS, GLOVE } from "./primitives.js";

const TAU = Math.PI * 2;
export const NOSE = 1.9;
const SEAT = [0.04, 1.69]; // lomo del caballo: desde ahí se ubica el jinete

const shared = (g) => ((g.userData.shared = true), g);
const HELMET = shared(new THREE.SphereGeometry(0.098, 18, 10, 0, TAU, 0, Math.PI / 2));
const PEAK = shared(new THREE.BoxGeometry(0.09, 0.012, 0.11));
const CLOTH_L = shared(new THREE.SphereGeometry(1, 16, 12, Math.PI / 2 - 0.36, 0.72, 0.55, 0.95));
const CLOTH_R = shared(new THREE.SphereGeometry(1, 16, 12, Math.PI * 1.5 - 0.36, 0.72, 0.55, 0.95));
const WHIP = shared(new THREE.CylinderGeometry(0.008, 0.012, 0.55, 5));

function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function clothTexture(cloth, num) {
  return canvasTex(256, 200, (g, w, h) => {
    g.fillStyle = cloth[0]; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = cloth[1];
    g.font = "bold 120px Georgia, 'Times New Roman', serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(num), w / 2, h / 2 + 8);
  });
}

function jacketTexture(silks) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = silks.jacket; g.fillRect(0, 0, w, h);
    g.fillStyle = silks.sleeves;
    switch (silks.pattern) {
      case "hoops": for (let y = 8; y < h; y += 26) g.fillRect(0, y, w, 11); break;
      case "band": g.fillRect(0, h * 0.42, w, h * 0.16); break;
      case "halves": g.fillRect(0, 0, w / 2, h); break;
      case "sash":
        g.save(); g.translate(w / 2, h / 2); g.rotate(0.7); g.fillRect(-w, -9, w * 2, 18); g.restore(); break;
      case "stars":
        for (let i = 0; i < 18; i++) { g.beginPath(); g.arc((i * 37) % w, (i * 23 + (i % 3) * 9) % h, 6, 0, TAU); g.fill(); }
        break;
    }
  });
}

function buildJockey(seat, h) {
  const capM = std(h.silks.cap, 0.5);
  const sleeveM = std(h.silks.sleeves, 0.55);
  const jacketM = std("#ffffff", 0.55, { map: jacketTexture(h.silks) });

  const jockey = group(seat, [0, 0, 0]);
  blob(jockey, [0.02, 1.9, 0], [0.13, 0.1, 0.15], PANTS);
  for (const s of [1, -1]) {
    capsule(jockey, [0.02, 1.88, 0.11 * s], [0.36, 1.8, 0.24 * s], 0.06, PANTS);
    capsule(jockey, [0.36, 1.8, 0.24 * s], [0.24, 1.56, 0.3 * s], 0.045, BLACK);
  }
  const upper = group(jockey, [0.04, 1.95, 0]);
  capsule(upper, [0, 0, 0], [0.38, 0.13, 0], 0.13, jacketM, 1.15);
  blob(upper, [0.58, 0.2, 0], [0.075, 0.08, 0.07], SKIN);
  const helmet = mesh(upper, HELMET, capM);
  helmet.position.set(0.56, 0.22, 0); helmet.rotation.z = -0.35;
  const peak = mesh(upper, PEAK, capM);
  peak.position.set(0.66, 0.25, 0); peak.rotation.z = -0.25;
  const arms = [];
  for (const s of [1, -1]) {
    const sh = group(upper, [0.36, 0.11, 0.16 * s]);
    capsule(sh, [0, 0, 0], [0.17, -0.15, 0.04 * s], 0.045, sleeveM);
    const el = group(sh, [0.17, -0.15, 0.04 * s]);
    capsule(el, [0, 0, 0], [0.25, -0.02, -0.08 * s], 0.04, sleeveM);
    const hand = new THREE.Object3D(); hand.position.set(0.27, -0.02, -0.08 * s); el.add(hand);
    blob(el, [0.27, -0.02, -0.08 * s], [0.035, 0.035, 0.035], GLOVE);
    arms.push({ sh, el, hand });
  }
  // fusta en la mano del lado de la cámara
  const whip = mesh(arms[0].el, WHIP, BLACK);
  whip.position.set(0.2, 0.18, -0.08); whip.rotation.z = 0.5;
  return { jockey, upper, arms, textures: [jacketM.map] };
}

/** h: competidor de la carrera ({ mount, coat, silks, cloth, num }) */
export function buildHorse(h) {
  const root = new THREE.Group();
  const pivot = group(root, [0, 1.3, 0]);
  const inner = group(pivot, [0, -1.3, 0]);

  const body = (MOUNTS[h.mount] ?? MOUNTS.horse).build(inner, h);

  // mandil (parches que envuelven el torso)
  const clothM = std("#ffffff", 0.75, { map: clothTexture(h.cloth, h.num) });
  for (const geo of [CLOTH_L, CLOTH_R]) {
    const patch = mesh(inner, geo, clothM);
    patch.castShadow = false;
    patch.position.set(...body.cloth.at); patch.scale.set(...body.cloth.size);
  }

  const seat = group(inner, [body.seat[0] - SEAT[0], body.seat[1] - SEAT[1], 0]);
  const rider = buildJockey(seat, h);

  const reinGeo = new THREE.BufferGeometry();
  reinGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3));
  const reins = new THREE.LineSegments(reinGeo, new THREE.LineBasicMaterial({ color: "#1a120c" }));
  reins.frustumCulled = false; inner.add(reins);

  return { ...body, ...rider, root, pivot, inner, reins, textures: [...rider.textures, clothM.map, ...(body.textures ?? [])] };
}

export function disposeHorse(H) {
  H.root.traverse((o) => {
    if (!o.isMesh && !o.isLineSegments) return;
    if (o.isLineSegments) o.geometry.dispose();
    if (!SHARED_MATS.has(o.material) && !o.material.userData.shared) o.material.dispose();
  });
  H.textures.forEach((t) => t.dispose());
}

function legAngles(p, L, run) {
  const s = Math.sin(TAU * p), c = Math.cos(TAU * p);
  const a = L.front ? run * (0.62 * s + 0.12) : run * (0.55 * s - 0.08) + (1 - run) * L.stance;
  const b = L.front ? run * (1.05 * Math.max(0, c) + 0.12) : run * (0.95 * Math.max(0, -c) + 0.2) + (1 - run) * L.stance * 2.75;
  return { a, rel: L.front ? -b : b };
}

const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();

/** s: { phase, run (0..1), pitch, headDrop, slump, drive (0..1, empuje final), time } */
export function poseHorse(H, s) {
  const p = s.phase, run = s.run;
  let minFoot = Infinity;
  for (const L of H.legs) {
    const { a, rel } = legAngles(p + L.off, L, run);
    L.g.rotation.z = a; L.knee.rotation.z = rel;
    const foot = L.g.position.y - L.l1 * Math.cos(a) - L.l2 * Math.cos(a + rel);
    if (foot < minFoot) minFoot = foot;
  }
  const bob = run * 0.07 * Math.sin(TAU * p + 0.6);
  H.pivot.position.y = 1.3 + bob + Math.max(0, -(minFoot + bob));
  H.pivot.rotation.z = -((s.pitch || 0) + run * 0.035 * Math.sin(TAU * p + 1.4));
  H.neck.rotation.z = -(run * 0.08 * Math.sin(TAU * p + 2.2) + (s.headDrop || 0) * (H.neckDrop ?? 1));
  H.tail.rotation.z = 0.25 * run + 0.1 * run * Math.sin(TAU * p + 2);
  H.tail2.rotation.z = 0.25 * run + 0.12 * Math.sin(TAU * p + 2.8);
  H.animate?.(s);

  const slump = s.slump || 0, drive = s.drive || 0;
  H.jockey.position.y = run * 0.04 * Math.sin(TAU * p + 3.4) - bob * 0.6 - slump * 0.06;
  H.upper.rotation.z = slump * 0.35 - drive * 0.06;
  const pump = run * (0.06 + 0.07 * drive) * Math.sin(TAU * p);
  H.arms[1].sh.rotation.z = pump * 2.2; H.arms[1].el.rotation.z = -pump * 1.5;
  // en la recta final, el brazo de la fusta sube y baja al ritmo del galope
  const whipUp = drive * (0.9 + 0.7 * Math.sin(TAU * p * 0.5));
  H.arms[0].sh.rotation.z = pump * 2.2 + whipUp; H.arms[0].el.rotation.z = -pump * 1.5 + whipUp * 0.4;
  // en el podio el ganador se endereza y levanta el brazo
  const cel = s.celebrate || 0;
  if (cel) {
    H.upper.rotation.z += cel * 0.55;
    H.arms[0].sh.rotation.z = cel * (2.3 + 0.25 * Math.sin(performance.now() / 180));
    H.arms[0].el.rotation.z = cel * 0.5;
  }

  // riendas desde las manos al bocado
  const pos = H.reins.geometry.attributes.position;
  H.inner.updateMatrixWorld(true);
  H.bit.getWorldPosition(tmpB); H.inner.worldToLocal(tmpB);
  for (let i = 0; i < 2; i++) {
    if (i === 0 && (drive > 0.3 || cel)) { pos.setXYZ(0, tmpB.x, tmpB.y, tmpB.z); pos.setXYZ(1, tmpB.x, tmpB.y, tmpB.z); continue; }
    H.arms[i].hand.getWorldPosition(tmpA); H.inner.worldToLocal(tmpA);
    pos.setXYZ(i * 2, tmpA.x, tmpA.y, tmpA.z);
    pos.setXYZ(i * 2 + 1, tmpB.x, tmpB.y, tmpB.z + (i ? -0.08 : 0.08));
  }
  pos.needsUpdate = true;
}
