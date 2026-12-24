// Puesta en escena de las locuras: mueve a la montura afectada y le agrega la utilería.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { ANTICS, planAntics } from "./antics-plan.js";
import { posAt } from "./race.js";
import { trackXZ, headingAngle } from "./track.js";
import { warp } from "./obstacles.js";
import { smooth } from "./math.js";

const TAU = Math.PI * 2;
// sube, se mantiene y baja
const arc = (u, rise = 0.25) => smooth(0, rise, u) * (1 - smooth(1 - rise, 1, u));

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });
const basic = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, blending: opacity < 1 ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: opacity === 1 });

function add(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

// Cada utilería devuelve { object, at: "horse" | "world", tick(u, time) }.
const PROPS = {
  rocket() {
    const g = new THREE.Group();
    const red = std("#d7263d"), white = std("#f2f4f8", { metalness: 0.4 });
    add(g, new THREE.CylinderGeometry(0.22, 0.22, 1.3, 16), white, -0.55, 2.15).rotation.z = -Math.PI / 2;
    add(g, new THREE.ConeGeometry(0.22, 0.42, 16), red, 0.31, 2.15).rotation.z = -Math.PI / 2;
    for (const [y, z, rx] of [[0.26, 0, 0], [-0.1, 0.24, 2.1], [-0.1, -0.24, -2.1]]) add(g, new THREE.BoxGeometry(0.4, 0.26, 0.04), red, -1.05, 2.15 + y, z).rotation.x = rx;
    const flames = [["#ff5a1f", 0.3, 1.7, 0.6], ["#ffc21f", 0.19, 1.2, 0.8], ["#fff6c0", 0.1, 0.7, 1]].map(([c, r, len, o]) => {
      const f = add(g, new THREE.ConeGeometry(r, len, 12), basic(c, o), -1.2 - len / 2, 2.15);
      f.rotation.z = Math.PI / 2;
      return { f, len };
    });
    return { object: g, at: "horse", tick: (u, time) => flames.forEach(({ f, len }, i) => { const k = 0.8 + 0.3 * Math.sin(time * 37 + i); f.scale.y = k; f.position.x = -1.2 - (len * k) / 2; }) };
  },
  balloons() {
    const g = new THREE.Group();
    const tones = ["#e5484d", "#ffd23b", "#38bdf8", "#4ade80", "#c77dff", "#ff8a3d", "#f472b6"];
    const string = new THREE.LineBasicMaterial({ color: "#f5efe0" });
    tones.forEach((c, i) => {
      const x = Math.cos(i * 2.4) * (0.25 + i * 0.09), z = Math.sin(i * 2.4) * (0.25 + i * 0.09), y = 4 + (i % 3) * 0.35;
      add(g, new THREE.SphereGeometry(0.34, 16, 12), std(c, { roughness: 0.25, emissive: c, emissiveIntensity: 0.2 }), x, y, z).scale.y = 1.2;
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.9, 0), new THREE.Vector3(x, y - 0.4, z)]), string));
    });
    return { object: g, at: "horse", tick: (u, time) => { g.rotation.y = Math.sin(time * 1.4) * 0.25; g.visible = u < 0.9; } };
  },
  ufo() {
    const g = new THREE.Group();
    const ship = new THREE.Group();
    add(ship, new THREE.SphereGeometry(1, 28, 10), std("#9aa6bd", { metalness: 0.8, roughness: 0.25 })).scale.set(2.4, 0.5, 2.4);
    add(ship, new THREE.SphereGeometry(0.95, 20, 10, 0, TAU, 0, Math.PI / 2), std("#8ff0d0", { transparent: true, opacity: 0.65, emissive: "#2a8a70" }), 0, 0.28);
    const lamps = Array.from({ length: 8 }, (_, i) => add(ship, new THREE.SphereGeometry(0.16, 8, 6), basic("#ffe14a"), Math.cos((i * TAU) / 8) * 2.2, -0.05, Math.sin((i * TAU) / 8) * 2.2));
    g.add(ship);
    const beam = add(g, new THREE.ConeGeometry(1.7, 1, 24, 1, true), basic("#9dffcf", 0.3));
    beam.material.side = THREE.DoubleSide;
    return {
      object: g, at: "horse",
      tick: (u, time, lift) => {
        const high = 6.8 - lift + (1 - smooth(0, 0.18, u) * (1 - smooth(0.82, 1, u))) * 14;
        ship.position.y = high;
        ship.rotation.y = time * 3;
        beam.visible = u > 0.14 && u < 0.84;
        beam.scale.y = high + lift - 0.2;
        beam.position.y = high - beam.scale.y / 2;
        lamps.forEach((l, i) => (l.visible = Math.floor(time * 10 + i) % 3 !== 0));
      },
    };
  },
  banana() {
    const g = new THREE.Group();
    const peel = std("#ffd93b", { emissive: "#6a5200" });
    for (let i = 0; i < 4; i++) {
      const strip = add(g, new THREE.CapsuleGeometry(0.11, 0.55, 4, 8), peel);
      strip.position.set(Math.cos((i * TAU) / 4) * 0.34, 0.08, Math.sin((i * TAU) / 4) * 0.34);
      strip.rotation.set(Math.sin((i * TAU) / 4) * 1.4, 0, -Math.cos((i * TAU) / 4) * 1.4);
    }
    add(g, new THREE.ConeGeometry(0.12, 0.35, 8), peel, 0, 0.22);
    g.scale.setScalar(1.6);
    return { object: g, at: "world", tick: () => {} };
  },
  flip: () => null,
  giant: () => null,
  tiny: () => null,
  bees() {
    const g = new THREE.Group();
    const yellow = basic("#ffd21f"), dark = basic("#1a1408");
    const swarm = Array.from({ length: 46 }, (_, i) => add(g, new THREE.SphereGeometry(0.06, 6, 5), i % 3 ? yellow : dark));
    return {
      object: g, at: "horse",
      tick: (u, time) => {
        const near = smooth(0, 0.3, u), away = smooth(0.8, 1, u);
        swarm.forEach((b, i) => b.position.set(
          0.3 - (1 - near) * 5 - away * 6 + Math.sin(time * (5 + (i % 5)) + i) * (0.5 + (i % 4) * 0.2),
          2.4 + Math.sin(time * (7 + (i % 3)) + i * 2) * 0.5 + away * 2,
          Math.cos(time * (6 + (i % 4)) + i * 3) * 0.7,
        ));
      },
    };
  },
  dog() {
    const g = new THREE.Group();
    const fur = std("#c58b4a"), dark = std("#5a3a1c");
    const body = new THREE.Group(); body.position.y = 0.62; g.add(body);
    add(body, new THREE.CapsuleGeometry(0.22, 0.6, 4, 10), fur).rotation.z = Math.PI / 2;
    add(body, new THREE.SphereGeometry(0.2, 14, 10), fur, 0.52, 0.22);
    add(body, new THREE.CapsuleGeometry(0.08, 0.16, 4, 8), fur, 0.72, 0.17).rotation.z = Math.PI / 2;
    add(body, new THREE.SphereGeometry(0.05, 8, 6), dark, 0.86, 0.18);
    for (const z of [0.14, -0.14]) { add(body, new THREE.CapsuleGeometry(0.06, 0.18, 4, 8), dark, 0.42, 0.34, z).rotation.z = 0.9; add(body, new THREE.SphereGeometry(0.03, 6, 5), dark, 0.68, 0.28, z * 0.6); }
    const tail = add(body, new THREE.CapsuleGeometry(0.045, 0.34, 4, 8), fur, -0.55, 0.22);
    add(body, new THREE.BoxGeometry(0.2, 0.05, 0.32), std("#d7263d"), 0.36, 0.1);
    const legs = [[0.3, 0.14], [0.3, -0.14], [-0.3, 0.14], [-0.3, -0.14]].map(([x, z]) => {
      const hip = new THREE.Group(); hip.position.set(x, -0.08, z); body.add(hip);
      add(hip, new THREE.CapsuleGeometry(0.06, 0.36, 4, 8), fur, 0, -0.26);
      return hip;
    });
    g.scale.setScalar(1.25);
    return {
      object: g, at: "world",
      tick: (u, time) => {
        legs.forEach((l, i) => (l.rotation.z = Math.sin(time * 16 + (i < 2 ? 0 : 2.4) + i * 0.3) * 0.8));
        body.position.y = 0.62 + Math.abs(Math.sin(time * 16)) * 0.14;
        tail.rotation.z = 0.8 + Math.sin(time * 20) * 0.4;
      },
    };
  },
};

export class Antics {
  constructor(scene, race, horses, offsetOf) {
    this.scene = scene;
    this.race = race;
    this.offsetOf = offsetOf;
    this.list = planAntics(race).map((a) => {
      const prop = PROPS[a.type]();
      if (prop) {
        prop.object.visible = false;
        (prop.at === "horse" ? horses[a.horse].root : scene).add(prop.object);
      }
      return { ...a, prop, said: false };
    });
  }

  /** Frases de las locuras que comienzan hasta el instante t (cada una una vez). */
  lines(t) {
    return this.list.filter((a) => !a.said && t >= a.t0 && t < a.t0 + a.dur).map((a) => {
      a.said = true;
      return { horse: a.horse, text: `${ANTICS[a.type].icon} ${ANTICS[a.type].line(this.race.names[a.horse])}` };
    });
  }

  /** Efecto sobre el competidor i en el instante t: { lift, yaw, roll, scale }. */
  effect(i, t) {
    const fx = { lift: 0, yaw: 0, roll: 0, pitch: 0, scale: 1 };
    for (const a of this.list) {
      if (a.horse !== i) continue;
      const u = (t - a.t0) / a.dur;
      if (u <= 0 || u >= 1) continue;
      if (a.type === "rocket") { fx.lift += arc(u) * 0.5; fx.pitch -= arc(u) * 0.12; }
      else if (a.type === "balloons") { fx.lift += arc(u, 0.35) * 3.2; fx.roll += Math.sin(u * 14) * 0.1 * arc(u); }
      else if (a.type === "ufo") { fx.lift += arc(u, 0.34) * 3.6; fx.yaw += Math.sin(u * 10) * 0.5 * arc(u); fx.roll += Math.sin(u * 17) * 0.2 * arc(u); }
      else if (a.type === "banana") { const k = smooth(0.18, 0.55, u); fx.yaw += k * TAU * 2; fx.lift += Math.sin(Math.min(1, k) * Math.PI) * 0.9; }
      else if (a.type === "flip") { const k = smooth(0.2, 0.62, u); fx.roll += k * TAU; fx.lift += Math.sin(k * Math.PI) * 2.6; }
      else if (a.type === "giant") fx.scale = 1 + arc(u, 0.2) * 0.85;
      else if (a.type === "tiny") fx.scale = 1 - arc(u, 0.2) * 0.55;
      else if (a.type === "bees") fx.roll += Math.sin(u * 40) * 0.05 * arc(u);
    }
    return fx;
  }

  // pone un objeto sobre la pista, subido a ella si la pista va por el aire
  drop(object, s, off) {
    const stunt = this.race.cfg?.stunts ? warp(s) : null;
    const p = trackXZ(s + (stunt?.ds ?? 0), off + (stunt?.side ?? 0));
    object.position.set(p.x, stunt?.y ?? 0, p.z);
  }

  update(t, time) {
    for (const a of this.list) {
      if (!a.prop) continue;
      const u = (t - a.t0) / a.dur;
      const { object } = a.prop;
      object.visible = u > 0 && u < 1;
      if (a.type === "banana") object.visible = u > -0.5 && u < 1.3;
      if (!object.visible) continue;
      if (a.type === "banana") {
        // la cáscara espera donde el competidor va a resbalar
        const h = this.race.horses[a.horse], at = a.t0 + a.dur * 0.18;
        this.drop(object, posAt(h, at) - 0.6, this.offsetOf(a.horse, at));
      } else if (a.type === "dog") {
        // entra desde el interior, corre junto al puntero y se vuelve
        const s = Math.max(...this.race.horses.map((h) => posAt(h, t))) - 3 + Math.sin(u * 9) * 3;
        const off = 0.7 - (1 - arc(u, 0.2)) * 7;
        this.drop(object, s, off);
        object.rotation.y = headingAngle(s);
      }
      a.prop.tick(u, time, this.effect(a.horse, t).lift);
    }
  }

  dispose() {
    for (const a of this.list) {
      if (!a.prop) continue;
      a.prop.object.removeFromParent();
      a.prop.object.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    }
  }
}
