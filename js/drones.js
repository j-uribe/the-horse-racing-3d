// Show de drones sobre el podio: cientos de luces que despegan del césped,
// escriben el nombre del ganador y se reagrupan en la figura de su montura.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { smooth } from "./math.js";

const COUNT = 1100;
const TEXT_SECONDS = 7, ICON_SECONDS = 4;

// puntos encendidos de un dibujo hecho en un lienzo, repartidos parejo y centrados en (0,0), en metros
function sample(draw, maxWidth, maxHeight) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024; canvas.height = 256;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff";
  draw(g, canvas.width / 2, canvas.height / 2);
  const data = g.getImageData(0, 0, canvas.width, canvas.height).data;
  const lit = (step) => {
    const out = [];
    for (let y = 0; y < canvas.height; y += step) for (let x = 0; x < canvas.width; x += step) if (data[(y * canvas.width + x) * 4 + 3] > 140) out.push([x, y]);
    return out;
  };
  let step = 3;
  while (step < 14 && lit(step).length > COUNT) step++;
  const points = lit(step);
  if (!points.length) return [[0, 0]];
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = Math.min(maxWidth / Math.max(1, x1 - x0), maxHeight / Math.max(1, y1 - y0));
  return points.map(([x, y]) => [(x - (x0 + x1) / 2) * k, ((y0 + y1) / 2 - y) * k]);
}

// una línea grande, o dos más chicas
const writing = (...lines) => (g, x, y) => {
  const size = lines.length > 1 ? 112 : 150;
  g.font = `900 ${size}px system-ui, sans-serif`;
  lines.forEach((line, i) => g.fillText(line, x, y + (i - (lines.length - 1) / 2) * size * 1.08, 990));
};
const emblem = (icon) => (g, x, y) => {
  g.font = "200px system-ui, sans-serif";
  g.fillText(icon, x, y);
};

// luz redonda con borde oscuro, para que se lea también de día
function lamp() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d");
  const fill = (r, style) => { g.fillStyle = style; g.beginPath(); g.arc(32, 32, r, 0, Math.PI * 2); g.fill(); };
  fill(31, "rgba(20,10,0,0.65)");
  fill(23, "#ffffff");
  return new THREE.CanvasTexture(canvas);
}

export function createDrones(scene) {
  const geometry = new THREE.BufferGeometry();
  const position = new Float32Array(COUNT * 3), color = new Float32Array(COUNT * 3);
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(color, 3));
  const material = new THREE.PointsMaterial({ size: 0.55, map: lamp(), vertexColors: true, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false; points.renderOrder = 20; points.visible = false;
  scene.add(points);

  const shades = ["#ffd23b", "#ffb300", "#fff3c4"].map((c) => new THREE.Color(c));
  const from = new Float32Array(COUNT * 3), delay = new Float32Array(COUNT);
  let shapes = [], clock = 0, current = -1;

  // dron i → punto de la figura (los que sobran duplican puntos, apenas corridos)
  const place = (shape, i) => {
    const [x, y] = shape.dots[(i * 7919) % shape.dots.length];
    const spare = i >= shape.dots.length ? 0.09 : 0;
    return [x + spare * Math.sin(i), y + spare * Math.cos(i * 1.7), 0];
  };

  return {
    /** La figura queda 26 m detrás de "center", de cara a quien mira desde el ángulo "angle". */
    face(center, angle) {
      points.position.set(center.x - Math.sin(angle) * 26, points.position.y, center.z - Math.cos(angle) * 26);
      points.rotation.y = angle;
    },

    launch({ name, message, icon, height }) {
      shapes = [
        { seconds: TEXT_SECONDS, dots: sample(writing(name.toUpperCase()), 16, 4.2) },
        { seconds: ICON_SECONDS, dots: sample(emblem(icon), 12, 6) },
      ];
      // si hay algo en juego, se escribe entre el nombre y la figura
      if (message) shapes.splice(1, 0, { seconds: TEXT_SECONDS, dots: sample(writing(...message.map((t) => t.toUpperCase())), 16, 6.4) });
      points.position.y = height;
      clock = 0; current = -1;
      for (let i = 0; i < COUNT; i++) {
        from.set([(Math.random() - 0.5) * 30, -height - 0.5, (Math.random() - 0.5) * 10], i * 3);
        delay[i] = Math.random() * 0.8;
        shades[i % shades.length].toArray(color, i * 3);
      }
      position.set(from);
      geometry.attributes.color.needsUpdate = geometry.attributes.position.needsUpdate = true;
      points.visible = true;
    },

    update(dt) {
      if (!points.visible) return;
      clock += dt;
      let since = clock % shapes.reduce((sum, shape) => sum + shape.seconds, 0), index = 0;
      while (since >= shapes[index].seconds) since -= shapes[index++].seconds;
      if (index !== current) {
        // nueva figura: cada dron parte desde donde está
        if (current >= 0) from.set(position);
        current = index;
      }
      for (let i = 0; i < COUNT; i++) {
        const to = place(shapes[index], i), k = smooth(delay[i], delay[i] + 1.5, since);
        const hover = 0.05 * Math.sin(clock * 3 + i);
        for (let a = 0; a < 3; a++) position[i * 3 + a] = from[i * 3 + a] + (to[a] - from[i * 3 + a]) * k + (a === 1 ? hover : 0);
      }
      geometry.attributes.position.needsUpdate = true;
    },

    clear() { points.visible = false; },
  };
}
