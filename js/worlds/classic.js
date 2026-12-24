import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { buildMountains, buildTrees, buildFlowerBeds, buildGrass } from "../scenery.js";
import { std, add, buildLake, flyby, canvasTexture } from "./common.js";
import { CENTER } from "../track.js";

// globo aerostático a rayas
function balloon(parent, colors, x, z, y, size) {
  const g = new THREE.Group();
  const tex = canvasTexture(256, 64, (c, w, h) => {
    for (let i = 0; i < 12; i++) { c.fillStyle = colors[i % colors.length]; c.fillRect((i * w) / 12, 0, w / 12 + 1, h); }
  });
  const envelope = add(g, new THREE.SphereGeometry(1, 24, 18), std("#ffffff", 0.7, { map: tex, fog: false }), 0, 0, 0);
  envelope.scale.set(size, size * 1.2, size);
  add(g, new THREE.ConeGeometry(size * 0.55, size * 0.8, 12, 1, true), std(colors[0], 0.7, { fog: false, side: THREE.DoubleSide }), 0, -size * 1.25, 0).rotation.x = Math.PI;
  add(g, new THREE.BoxGeometry(size * 0.3, size * 0.25, size * 0.3), std("#6b4a2b", 1, { fog: false }), 0, -size * 1.95, 0);
  g.position.set(x, y, z);
  parent.add(g);
  return (time) => { g.position.y = y + Math.sin(time * 0.5 + x) * 4; g.position.x = x + Math.sin(time * 0.05 + z) * 30; g.rotation.y = time * 0.05; };
}

export default {
  key: "classic",
  label: "Cordillera",
  icon: "🏔️",
  surface: "Pasto",
  build(group) {
    buildLake(group, std("#b9a47a", 1), std("#3f6f8a", 0.12, { metalness: 0.2 }));
    buildTrees(group);
    buildFlowerBeds(group);
    buildGrass(group);
    const mountains = buildMountains(group);
    const balloons = [
      balloon(group, ["#d7263d", "#f4f1e8"], CENTER.x - 260, -520, 62, 16),
      balloon(group, ["#1d4cb8", "#f4c542"], CENTER.x + 190, -640, 92, 18),
      balloon(group, ["#1c7f37", "#f4f1e8", "#ee7718"], CENTER.x + 20, -820, 55, 14),
    ];
    return {
      tint: (hourTint, rain) => { mountains.color.set(hourTint); if (rain) mountains.color.multiplyScalar(0.7); },
      update: (time) => balloons.forEach((b) => b(time)),
    };
  },
};
