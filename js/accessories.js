// Accesorios de cada competidor: se cuelgan de la cabeza, el cuello, la cola o
// el jinete, así que sirven para cualquier montura.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

import { ACCESSORY_KEYS } from "./share.js";

const TAU = Math.PI * 2;
const shared = (o) => { o.userData.shared = true; return o; };
const mat = (color, roughness = 0.6, extra = {}) => shared(new THREE.MeshStandardMaterial({ color, roughness, ...extra }));

const G = {
  band: shared(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 20, 1, true)),
  spike: shared(new THREE.ConeGeometry(0.035, 0.13, 6)),
  gem: shared(new THREE.SphereGeometry(0.025, 8, 6)),
  lens: shared(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 20)),
  temple: shared(new THREE.BoxGeometry(0.2, 0.018, 0.018)),
  bridge: shared(new THREE.BoxGeometry(0.02, 0.018, 0.25)),
  hat: shared(new THREE.ConeGeometry(0.13, 0.42, 18)),
  ring: shared(new THREE.TorusGeometry(0.11, 0.02, 8, 24)),
  pom: shared(new THREE.SphereGeometry(0.055, 10, 8)),
  whisker: shared(new THREE.TorusGeometry(0.085, 0.028, 8, 16, Math.PI * 0.9)),
  chain: shared(new THREE.TorusGeometry(0.24, 0.028, 8, 30)),
  medal: shared(new THREE.CylinderGeometry(0.09, 0.09, 0.025, 20)),
  loop: shared(new THREE.ConeGeometry(0.12, 0.24, 12)),
};
const M = {
  gold: mat("#ffcb2e", 0.25, { metalness: 0.8, emissive: "#5a3d00", emissiveIntensity: 0.6, side: THREE.DoubleSide }),
  ruby: mat("#e0113a", 0.2, { emissive: "#70001a", emissiveIntensity: 0.8 }),
  lens: mat("#0a0c10", 0.08, { metalness: 0.9 }),
  frame: mat("#ff3d7f", 0.4),
  party: mat("#2d7ff0", 0.5), trim: mat("#ffe14a", 0.5),
  hair: mat("#2b160a", 0.9),
  ribbon: mat("#ff4f9a", 0.45),
};

function part(parent, g, m, [x, y, z = 0], { rx = 0, ry = 0, rz = 0, s = 1 } = {}) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  if (Array.isArray(s)) o.scale.set(...s);
  else o.scale.setScalar(s);
  parent.add(o);
  return o;
}

// capa que flamea desde los hombros del jinete
function cape(horse, color) {
  const geometry = new THREE.PlaneGeometry(0.95, 0.46, 12, 4);
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.55, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.15 });
  geometry.rotateX(-Math.PI / 2); // tendida sobre la espalda
  geometry.translate(-0.475, 0, 0); // nace en el borde delantero
  const base = geometry.attributes.position.array.slice();
  const o = new THREE.Mesh(geometry, material);
  o.position.set(0.36, 0.27, 0);
  horse.upper.add(o);
  horse.textures.push(geometry); // se libera junto con el resto del caballo
  return ({ run = 0, time = 0 }) => {
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], far = -x / 0.95; // 0 en los hombros, 1 en la punta
      const wave = Math.sin(time * (4 + run * 10) - far * 6 + base[i * 3 + 2] * 3) * (0.02 + run * 0.09) * far;
      pos.setXYZ(i, x, base[i * 3 + 1] + wave + far * (run * 0.2 - (1 - run) * 0.42), base[i * 3 + 2] * (1 + far * 0.5));
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}

export const ACCESSORIES = {
  none: { label: "— Nada", add() {} },
  crown: {
    label: "👑 Corona",
    add({ head }) {
      const at = [-0.08, 0.3];
      part(head, G.band, M.gold, at, { rz: 0.25 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        part(head, G.spike, M.gold, [at[0] + Math.cos(a) * 0.11 - 0.025, at[1] + 0.09 + Math.cos(a) * 0.028, Math.sin(a) * 0.11], { rz: 0.25 });
      }
      part(head, G.gem, M.ruby, [at[0] + 0.125, at[1] + 0.03], {});
    },
  },
  shades: {
    label: "🕶️ Lentes",
    add({ head }) {
      for (const side of [1, -1]) {
        part(head, G.lens, M.lens, [0.1, 0.07, side * 0.14], { rx: Math.PI / 2 });
        part(head, G.ring, M.frame, [0.1, 0.07, side * 0.15], { s: 0.8 });
        part(head, G.temple, M.frame, [-0.04, 0.09, side * 0.14], {});
      }
      part(head, G.bridge, M.frame, [0.17, 0.1], {});
    },
  },
  party: {
    label: "🥳 Gorro de fiesta",
    add({ head }) {
      part(head, G.hat, M.party, [-0.1, 0.46], { rz: 0.3 });
      part(head, G.ring, M.trim, [-0.05, 0.28], { rx: Math.PI / 2, ry: 0.3, s: 1.15 });
      part(head, G.pom, M.ribbon, [-0.17, 0.68], {});
    },
  },
  cape: { label: "🦸 Capa", add: (horse) => cape(horse, "#d4142a") },
  moustache: {
    label: "🥸 Bigote",
    add({ head }) {
      for (const side of [1, -1]) part(head, G.whisker, M.hair, [0.47, -0.25, side * 0.09], { ry: Math.PI / 2 + side * 0.25, s: 1.25 });
    },
  },
  chain: {
    label: "⛓️ Cadena de oro",
    add({ neck }) {
      // ovalada como el cuello: más honda que ancha
      part(neck, G.chain, M.gold, [0.24, 0.24], { rx: Math.PI / 2, ry: 0.75, s: [1.3, 0.82, 1] });
      part(neck, G.chain, M.gold, [0.31, 0.29], { rx: Math.PI / 2, ry: 0.75, s: [1.12, 0.74, 1] });
      part(neck, G.medal, M.gold, [0.48, 0.03], { rz: Math.PI / 2 - 0.6 });
    },
  },
  bow: {
    label: "🎀 Moño",
    add({ head, tail }) {
      for (const [parent, at, s] of [[head, [-0.14, 0.31], 1], [tail, [-0.1, 0.09], 1.3]]) {
        for (const side of [1, -1]) part(parent, G.loop, M.ribbon, [at[0], at[1], side * 0.11 * s], { rx: -side * Math.PI / 2, s });
        part(parent, G.pom, M.ribbon, at, { s });
      }
    },
  },
};

// cabezas distintas de la del caballo: [corrimiento, escala]
const HEAD_FIT = {
  pig: [[0.01, 0.03, 0], [1.15, 1, 1.85]],
  ostrich: [[0, -0.09, 0], [0.8, 0.8, 0.85]],
  trex: [[0.06, -0.03, 0], [1.1, 1, 1.6]],
  dragon: [[0.02, 0, 0], [1, 1, 1.15]],
};

function fittedHead(head, mount) {
  const fit = HEAD_FIT[mount];
  if (!fit) return head;
  const g = new THREE.Group();
  g.position.set(...fit[0]);
  g.scale.set(...fit[1]);
  head.add(g);
  return g;
}

/** Viste al caballo; lo que se mueva se anima junto con el galope. */
export function accessorize(horse, key, mount) {
  if (key === "none" || !ACCESSORIES[key]) return;
  const update = ACCESSORIES[key].add({ ...horse, head: fittedHead(horse.head, mount) });
  if (!update) return;
  const animate = horse.animate;
  horse.animate = (s) => { animate?.(s); update(s); };
}
