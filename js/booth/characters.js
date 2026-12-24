// Los diez de la cabina (cinco relatores y sus comentaristas), armados por
// código con caras planas, como el resto del juego.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const LOOKS = {
  classic: {
    lead: { skin: "#d9a57c", hair: "sides", hairColor: "#d9d6cf", hat: "flatcap", hatColor: "#5b4636", brows: "#cfcac0", face: ["moustache"], beardColor: "#d9d6cf", jacket: "#7a5a34", shirt: "#f1ead8", tie: "#8c1d2c", headset: true },
    side: { skin: "#c9906a", hair: "ponytail", hairColor: "#3a2015", jacket: "#1f6f5c", shirt: "#f1ead8", headset: true, lips: "#b3463f" },
  },
  nature: {
    lead: { skin: "#dcae88", hair: "sides", hairColor: "#8c8478", hat: "safari", hatColor: "#c2ab75", face: ["beard", "moustache"], beardColor: "#a49c8e", jacket: "#8a7d4c", shirt: "#d8cfa6", binoculars: true },
    side: { skin: "#a9744f", hair: "bob", hairColor: "#1c140f", glasses: "#2b2b2b", jacket: "#5d7a4a", shirt: "#e9e4cf", lips: "#8e3b36" },
  },
  telenovela: {
    lead: { skin: "#e3b08c", hair: "diva", hairColor: "#6a1f14", jacket: "#a3174f", shirt: "#e3b08c", earrings: "#f0c24a", necklace: "#f0c24a", lips: "#d0102f", lashes: true },
    side: { skin: "#b98260", hair: "slick", hairColor: "#120d0c", face: ["moustache"], beardColor: "#120d0c", jacket: "#2a2440", shirt: "#ffffff", tie: "#a3174f" },
  },
  football: {
    lead: { skin: "#b97e58", hair: "curls", hairColor: "#1b120d", face: ["stubble"], jacket: "#1d4cb8", shirt: "#f4f4f0", headphones: "#e8b923", bigMouth: true },
    side: { skin: "#d6a27d", hair: "bald", hairColor: "#55504a", glasses: "#1c1c1c", face: ["beard"], beardColor: "#6d675f", jacket: "#33383f", shirt: "#c9d3dc", headphones: "#33383f" },
  },
  granny: {
    lead: { skin: "#e5b79a", hair: "bun", hairColor: "#e9e7e2", glasses: "#8a6a2e", round: true, jacket: "#7b5aa6", shirt: "#f1e6d6", shawl: "#b592d6", lips: "#b9606a", earrings: "#f3ead2" },
    side: { skin: "#d9a57c", hair: "sides", hairColor: "#e9e7e2", hat: "flatcap", hatColor: "#3f4a55", glasses: "#3a2a1a", face: ["moustache"], beardColor: "#e9e7e2", jacket: "#6d5a48", shirt: "#d9cdb4" },
  },
};

const mats = new Map();
export const flat = (color, roughness = 0.75) => {
  const key = `${color}|${roughness}`;
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness, flatShading: true }));
  return mats.get(key);
};

const ball = new THREE.IcosahedronGeometry(1, 1);
const gem = new THREE.IcosahedronGeometry(1, 0);
const cube = new THREE.BoxGeometry(1, 1, 1);
const tube = new THREE.CylinderGeometry(1, 1, 1, 7);
const taper = new THREE.CylinderGeometry(0.72, 1, 1, 8);
const ring = new THREE.TorusGeometry(1, 0.12, 4, 10);
const halfRing = new THREE.TorusGeometry(1, 0.09, 4, 9, Math.PI);

function part(parent, geo, color, [x, y, z], [sx, sy, sz], rot) {
  const m = new THREE.Mesh(geo, flat(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  if (rot) m.rotation.set(...rot);
  parent.add(m);
  return m;
}
const group = (parent, x, y, z) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};

function hair(head, look) {
  const c = look.hairColor, on = (geo, pos, size, rot) => part(head, geo, c, pos, size, rot);
  if (look.hair === "sides") {
    on(ball, [-0.5, 0.02, -0.1], [0.18, 0.28, 0.34]);
    on(ball, [0.5, 0.02, -0.1], [0.18, 0.28, 0.34]);
    on(ball, [0, 0.02, -0.38], [0.52, 0.4, 0.24]);
  } else if (look.hair === "ponytail") {
    on(ball, [0, 0.27, -0.08], [0.6, 0.42, 0.58]);
    on(ball, [0.2, 0.38, 0.32], [0.36, 0.14, 0.2], [0, 0, -0.35]);
    on(taper, [0.34, -0.1, -0.55], [0.17, 0.75, 0.17], [0.35, 0, 0.35]);
  } else if (look.hair === "bob") {
    on(ball, [0, 0.22, -0.1], [0.64, 0.48, 0.6]);
    on(cube, [-0.5, -0.12, -0.06], [0.2, 0.62, 0.55], [0, 0, -0.08]);
    on(cube, [0.5, -0.12, -0.06], [0.2, 0.62, 0.55], [0, 0, 0.08]);
  } else if (look.hair === "diva") {
    on(ball, [0, 0.4, -0.12], [0.74, 0.52, 0.66]);
    for (const s of [-1, 1]) {
      on(ball, [s * 0.58, 0.02, -0.14], [0.34, 0.44, 0.38]);
      on(ball, [s * 0.62, -0.46, -0.16], [0.3, 0.34, 0.32]);
    }
    on(ball, [-0.24, 0.45, 0.34], [0.34, 0.2, 0.22], [0, 0, 0.45]);
  } else if (look.hair === "slick") {
    on(ball, [0, 0.3, -0.1], [0.56, 0.34, 0.56]);
    on(ball, [0.1, 0.46, 0.2], [0.34, 0.16, 0.34], [0, 0, -0.2]);
  } else if (look.hair === "curls") {
    for (const [x, y, z, r] of [[-0.42, 0.3, 0.12, 0.24], [-0.16, 0.5, 0.2, 0.26], [0.18, 0.52, 0.18, 0.25], [0.44, 0.3, 0.1, 0.24], [-0.5, 0.05, -0.2, 0.26], [0.5, 0.05, -0.2, 0.26], [0, 0.46, -0.24, 0.36], [-0.3, 0.3, -0.36, 0.28], [0.3, 0.3, -0.36, 0.28]]) on(gem, [x, y, z], [r, r, r], [x * 3, y * 5, 0]);
  } else if (look.hair === "bald") {
    on(ball, [-0.5, -0.02, -0.14], [0.12, 0.2, 0.28]);
    on(ball, [0.5, -0.02, -0.14], [0.12, 0.2, 0.28]);
    on(ball, [0, -0.06, -0.4], [0.46, 0.26, 0.2]);
  } else if (look.hair === "bun") {
    on(ball, [0, 0.25, -0.08], [0.6, 0.44, 0.57]);
    on(gem, [0, 0.72, -0.22], [0.27, 0.27, 0.27]);
    for (const s of [-1, 1]) on(ball, [s * 0.48, 0.02, 0.04], [0.14, 0.3, 0.26]);
  }
}

function hat(head, look) {
  const c = look.hatColor;
  if (look.hat === "flatcap") {
    part(head, ball, c, [0, 0.45, -0.02], [0.62, 0.2, 0.62], [0.08, 0, 0]);
    part(head, cube, c, [0, 0.38, 0.55], [0.6, 0.07, 0.3], [0.12, 0, 0]);
  } else if (look.hat === "safari") {
    part(head, tube, c, [0, 0.38, 0], [0.86, 0.06, 0.86], [0.06, 0, 0]);
    part(head, taper, c, [0, 0.6, -0.02], [0.56, 0.4, 0.56]);
    part(head, tube, "#6b4a2b", [0, 0.46, -0.02], [0.565, 0.09, 0.565]);
  }
}

/** Devuelve las piezas que la cabina anima: cabeza, ojos, cejas, boca y brazos. */
export function buildCharacter(style, who) {
  const look = LOOKS[style]?.[who] ?? LOOKS.classic.lead;
  const root = new THREE.Group();
  const body = group(root, 0, 0, 0);
  part(body, taper, look.jacket, [0, -0.98, 0], [0.98, 0.95, 0.6]);
  part(body, cube, look.shirt, [0, -0.74, 0.43], [0.34, 0.44, 0.1], [-0.24, 0, 0]);
  if (look.tie) part(body, gem, look.tie, [0, -0.82, 0.52], [0.09, 0.3, 0.06], [-0.24, 0, 0]);
  if (look.shawl) part(body, taper, look.shawl, [0, -0.66, 0], [0.86, 0.36, 0.58]);
  if (look.necklace) part(body, ring, look.necklace, [0, -0.54, 0.22], [0.3, 0.3, 0.3], [1.2, 0, 0]);
  if (look.binoculars) for (const s of [-1, 1]) part(body, tube, "#1d1d1d", [s * 0.13, -0.96, 0.6], [0.12, 0.26, 0.12], [1.45, 0, 0]);
  part(body, tube, look.skin, [0, -0.48, 0], [0.2, 0.28, 0.2]);

  // brazos: cuelgan del hombro; al gritar se levantan
  const arms = [-1, 1].map((s) => {
    const shoulder = group(body, s * 0.78, -0.66, 0);
    part(shoulder, taper, look.jacket, [s * 0.08, -0.36, 0], [0.2, 0.72, 0.2]);
    part(shoulder, gem, look.skin, [s * 0.1, -0.8, 0.02], [0.17, 0.19, 0.15]);
    return shoulder;
  });

  const head = group(root, 0, 0, 0);
  part(head, ball, look.skin, [0, 0, 0], [0.55, 0.62, 0.52]);
  part(head, gem, look.skin, [0, -0.07, 0.53], [0.1, 0.15, 0.13]);
  for (const s of [-1, 1]) part(head, gem, look.skin, [s * 0.56, -0.03, -0.02], [0.08, 0.14, 0.1]);
  const eyes = [-1, 1].map((s) => {
    const eye = group(head, s * 0.2, 0.08, 0.485);
    part(eye, gem, "#fbf8f0", [0, 0, 0], [0.1, 0.085, 0.05]);
    part(eye, gem, "#1a130f", [0, 0, 0.045], [0.048, 0.056, 0.03]);
    if (look.lashes) part(eye, cube, "#1a0d0a", [s * 0.02, 0.085, 0.03], [0.22, 0.03, 0.04], [0, 0, s * 0.2]);
    return eye;
  });
  const brows = [-1, 1].map((s) => part(head, cube, look.brows ?? look.hairColor, [s * 0.2, 0.23, 0.51], [0.2, 0.052, 0.06]));
  const mouth = group(head, 0, -0.31, 0.47);
  const hole = part(mouth, ball, "#3a0d10", [0, 0, 0], [0.15, 0.03, 0.06]);
  const teeth = part(mouth, cube, "#f6f1e4", [0, 0.025, 0.045], [0.16, 0.035, 0.03]);
  const lips = look.lips ?? "#9c5a4c";
  const top = part(mouth, cube, lips, [0, 0.04, 0.03], [0.24, 0.035, 0.06]);
  const bottom = part(mouth, cube, lips, [0, -0.04, 0.03], [0.2, 0.04, 0.06]);

  const beard = look.beardColor;
  if (look.face?.includes("moustache")) for (const s of [-1, 1]) part(head, gem, beard, [s * 0.12, -0.22, 0.52], [0.16, 0.07, 0.08], [0, 0, s * -0.32]);
  let chin = null;
  if (look.face?.includes("beard")) {
    chin = group(head, 0, 0, 0);
    part(chin, ball, beard, [0, -0.55, 0.22], [0.37, 0.2, 0.32]);
    for (const s of [-1, 1]) part(chin, ball, beard, [s * 0.4, -0.3, 0.18], [0.16, 0.28, 0.26]);
  }
  if (look.face?.includes("stubble")) part(head, ball, "#7a5240", [0, -0.41, 0.2], [0.36, 0.2, 0.34]);

  if (look.glasses) {
    for (const s of [-1, 1]) {
      if (look.round) part(head, ring, look.glasses, [s * 0.2, 0.08, 0.57], [0.14, 0.14, 0.14]);
      else for (const [dx, dy, w, h] of [[0, 0.09, 0.28, 0.03], [0, -0.09, 0.28, 0.03], [-0.14, 0, 0.03, 0.2], [0.14, 0, 0.03, 0.2]]) part(head, cube, look.glasses, [s * 0.2 + dx, 0.08 + dy, 0.57], [w, h, 0.03]);
    }
    part(head, cube, look.glasses, [0, 0.11, 0.57], [0.13, 0.025, 0.03]);
  }
  if (look.earrings) for (const s of [-1, 1]) part(head, gem, look.earrings, [s * 0.57, -0.24, 0.05], [0.09, 0.11, 0.09]);
  hair(head, look);
  hat(head, look);

  if (look.headphones) {
    part(head, halfRing, look.headphones, [0, 0.14, -0.04], [0.68, 0.68, 0.9]);
    for (const s of [-1, 1]) part(head, tube, look.headphones, [s * 0.66, 0, -0.02], [0.2, 0.17, 0.2], [0, 0, Math.PI / 2]);
  }
  if (look.headset) {
    part(head, gem, "#23262b", [-0.6, -0.02, 0], [0.12, 0.17, 0.17]);
    part(head, tube, "#23262b", [-0.46, -0.24, 0.3], [0.025, 0.66, 0.025], [1.05, 0, -0.62]);
    part(head, gem, "#23262b", [-0.24, -0.4, 0.56], [0.07, 0.06, 0.06]);
  }

  return { root, body, head, eyes, brows, mouth: { hole, teeth, top, bottom, width: look.bigMouth ? 1.3 : 1 }, chin, arms };
}
