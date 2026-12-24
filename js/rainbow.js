// Arcoíris (doble) que sale sobre el podio cuando termina una carrera con lluvia.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { canvasTexture } from "./canvas-texture.js";

const BANDS = ["#8a3df5", "#3d55f5", "#2fb4ff", "#3fd968", "#ffe93d", "#ff9b2f", "#ff3d3d"];

// de adentro hacia afuera: violeta → rojo, con los bordes difuminados
function spectrum(colors) {
  return canvasTexture(8, 256, (g, w, h) => {
    const fill = g.createLinearGradient(0, h, 0, 0);
    fill.addColorStop(0, `${colors[0]}00`);
    colors.forEach((c, i) => fill.addColorStop(0.1 + (0.8 * i) / (colors.length - 1), c));
    fill.addColorStop(1, `${colors.at(-1)}00`);
    g.fillStyle = fill; g.fillRect(0, 0, w, h);
  });
}

function arc(inner, outer, colors) {
  const geometry = new THREE.RingGeometry(inner, outer, 128, 1, 0, Math.PI);
  const p = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5, (Math.hypot(p.getX(i), p.getY(i)) - inner) / (outer - inner));
  const material = new THREE.MeshBasicMaterial({ map: spectrum(colors), transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  return new THREE.Mesh(geometry, material);
}

/** Devuelve { group, show(strength) }; el grupo mira hacia su +z local. */
export function createRainbow() {
  const group = new THREE.Group();
  const main = arc(78, 92, BANDS);
  const echo = arc(108, 118, [...BANDS].reverse());
  group.add(main, echo);
  group.visible = false;
  return {
    group,
    show(strength) {
      group.visible = strength > 0;
      main.material.opacity = 0.62 * strength;
      echo.material.opacity = 0.22 * strength;
    },
  };
}
