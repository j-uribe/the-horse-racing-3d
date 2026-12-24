// Fotofinish como la de verdad: una rendija fija sobre el disco, columna por
// columna a lo largo del tiempo. Lo que cruzó primero queda más a la derecha.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { poseHorse, NOSE } from "./horse3d.js";
import { posAt, speedAt, LENGTH_M } from "./race.js";
import { trackXZ, RAIL_OUT } from "./track.js";

const TOP = 3.3, BOTTOM = -0.25; // metros que abarca la foto en vertical
const COL = 2; // ancho de cada columna, en px de pantalla

function studio() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#c9cdd1");
  scene.add(new THREE.HemisphereLight("#ffffff", "#6b6f66", 2.1));
  const key = new THREE.DirectionalLight("#fff4e0", 2);
  key.position.set(2, 4, 6);
  scene.add(key);
  return scene;
}

/**
 * Devuelve un canvas con la foto, o null si no se puede armar.
 * horses: modelos de Scene; offsetOf(i, t): distancia a la baranda.
 */
export function renderPhotoFinish(renderer, race, horses, offsetOf, maxHeight) {
  const winner = race.horses[race.order[0]];
  const runners = race.horses.filter((h) => !h.collapse);
  const times = runners.map((h) => h.finishT).sort((a, b) => a - b);
  // hasta el cuarto en cruzar, sin pasarse de 1,2 s
  const span = Math.min(1.2, times[Math.min(3, times.length - 1)] - winner.finishT + 0.24);
  const speed = speedAt(winner, winner.finishT);
  const height = Math.min(300, Math.floor(maxHeight));
  const pxPerMeter = height / (TOP - BOTTOM);
  const width = Math.round(Math.min(1500, Math.max(640, span * speed * pxPerMeter)) / COL) * COL;
  const cols = width / COL, lead = 0.035; // margen antes del primer hocico
  const dt = (span + lead) / cols;

  const out = document.createElement("canvas");
  out.width = width; out.height = height;
  const g = out.getContext("2d");

  const scene = studio();
  const slit = (dt * speed) / 2;
  const camera = new THREE.OrthographicCamera(-slit, slit, TOP, BOTTOM, 0.1, 80);
  camera.position.set(0, 0, RAIL_OUT + 20);
  // el disco: la marca roja que cruzan
  const post = new THREE.Mesh(new THREE.PlaneGeometry(10, 0.06), new THREE.MeshBasicMaterial({ color: "#f4f2ea" }));
  post.position.set(0, 0, -1);
  scene.add(post);

  const parents = horses.map((H) => H.root.parent);
  const saved = horses.map((H) => ({ visible: H.root.visible, scale: H.root.scale.x }));
  horses.forEach((H) => scene.add(H.root));

  const dpr = renderer.getPixelRatio(), gl = renderer.domElement;
  const size = renderer.getSize(new THREE.Vector2());
  renderer.setScissorTest(true);
  renderer.setViewport(0, 0, COL, height);
  renderer.setScissor(0, 0, COL, height);
  try {
    for (let c = 0; c < cols; c++) {
      const t = winner.finishT - lead + c * dt;
      horses.forEach((H, i) => {
        const h = race.horses[i];
        const x = posAt(h, t);
        // solo importan los que están pasando por la rendija
        H.root.visible = !h.collapse && Math.abs(x - race.distance - 1.6) < 4;
        if (!H.root.visible) return;
        const p = trackXZ(x - NOSE, offsetOf(i, t));
        H.root.position.set(p.x, 0, p.z);
        H.root.rotation.y = 0;
        H.root.scale.setScalar(1);
        poseHorse(H, { phase: h.phase0 + x / 6.8, run: 1, time: t, drive: 1 });
      });
      renderer.render(scene, camera);
      g.drawImage(gl, 0, gl.height - height * dpr, COL * dpr, height * dpr, width - (c + 1) * COL, 0, COL, height);
    }
  } finally {
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.x, size.y);
    horses.forEach((H, i) => {
      parents[i].add(H.root);
      H.root.visible = saved[i].visible;
      H.root.scale.setScalar(saved[i].scale);
    });
    post.geometry.dispose(); post.material.dispose();
  }

  // línea de disco y ficha en el hocico de cada uno
  const xOf = (t) => width - ((t - winner.finishT + lead) / (span + lead)) * width;
  const inFrame = race.order.map((i, k) => ({ h: race.horses[i], k })).filter(({ h }) => !h.collapse && h.finishT - winner.finishT < span);
  let lastX = Infinity, row = 0;
  for (const { h, k } of inFrame) {
    const x = xOf(h.finishT);
    row = lastX - x < 110 ? row + 1 : 0;
    lastX = x;
    g.strokeStyle = k === 0 ? "#e01e1e" : "rgba(20,20,20,0.55)"; g.lineWidth = k === 0 ? 2 : 1;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, height); g.stroke();
    const behind = ((h.finishT - winner.finishT) * speed) / LENGTH_M;
    const label = `${k + 1}° ${h.name}${k ? ` +${behind.toFixed(2)} c.` : ""}`;
    g.font = "600 13px system-ui, sans-serif";
    const w = g.measureText(label).width + 30, y = 6 + (row % 4) * 22;
    const bx = Math.max(2, Math.min(width - w - 2, x - w - 4));
    g.fillStyle = "rgba(10,25,18,0.88)"; g.fillRect(bx, y, w, 19);
    g.fillStyle = h.cloth[0]; g.fillRect(bx + 2, y + 2, 20, 15);
    g.fillStyle = h.cloth[1]; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 11px Georgia, serif";
    g.fillText(String(h.num), bx + 12, y + 10);
    g.fillStyle = "#f5efe0"; g.textAlign = "left"; g.font = "600 13px system-ui, sans-serif";
    g.fillText(label, bx + 26, y + 10);
  }
  return out;
}
