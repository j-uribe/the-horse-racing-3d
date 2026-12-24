// Pantalla gigante del césped interior y fuegos artificiales de la llegada.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { faceImage } from "./faces.js";

const TAU = Math.PI * 2;
const W = 1024, H = 512;

export class BigScreen {
  constructor(parent, x, z) {
    this.canvas = document.createElement("canvas");
    this.canvas.width = W; this.canvas.height = H;
    this.ctx = this.canvas.getContext("2d");
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.last = "";

    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const steel = new THREE.MeshStandardMaterial({ color: "#2b2f33", roughness: 0.6, metalness: 0.5 });
    const face = new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false, fog: false });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(23, 12, 0.8), steel);
    frame.position.y = 8; frame.castShadow = true;
    g.add(frame);
    for (const side of [1, -1]) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(22, 11), face);
      panel.position.set(0, 8, side * 0.42);
      if (side < 0) panel.rotation.y = Math.PI;
      g.add(panel);
    }
    for (const dx of [-8, 8]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.4, 0.7), steel);
      leg.position.set(dx, 1.6, 0); leg.castShadow = true;
      g.add(leg);
    }
    parent.add(g);
    this.show({ title: "THE HORSE RACING", subtitle: "Bienvenidos" });
  }

  /** info: { title, subtitle?, rows?: [{num, cloth, name}], hero?: {num, cloth, name} } */
  show(info) {
    const theme = this.theme ?? { bg: "#0d2018", accent: "#ffc93c", text: "#f7f2e4" };
    const key = JSON.stringify([info, theme.accent]);
    this.info = info;
    if (key === this.last) return;
    this.last = key;
    const g = this.ctx;
    const display = '"Chakra Petch", system-ui, sans-serif';
    g.fillStyle = theme.bg; g.fillRect(0, 0, W, H);
    g.fillStyle = theme.accent; g.fillRect(0, 0, W, 10); g.fillRect(0, H - 10, W, 10);
    g.textBaseline = "middle"; g.textAlign = "center";
    g.fillStyle = theme.accent; g.font = `700 54px ${display}`;
    g.fillText(info.title, W / 2, 52, W - 40);
    if (info.subtitle) { g.fillStyle = theme.text; g.font = `600 34px ${display}`; g.fillText(info.subtitle, W / 2, 104, W - 40); }
    const tag = (h, x, y, s) => {
      g.fillStyle = h.cloth[0];
      g.beginPath(); g.moveTo(x, y - s / 2); g.lineTo(x + s * 1.2, y - s / 2); g.lineTo(x + s * 1.2, y + s * 0.18);
      g.lineTo(x + s * 0.92, y + s / 2); g.lineTo(x, y + s / 2); g.fill();
      g.fillStyle = h.cloth[1]; g.textAlign = "center"; g.font = `700 ${s * 0.72}px ${display}`;
      g.fillText(String(h.num), x + s * 0.6, y + 3);
    };
    if (info.hero) {
      const face = faceImage(info.hero.name);
      tag(info.hero, W / 2 - (face ? 190 : 84), 210, face ? 120 : 140);
      if (face) {
        g.save(); g.beginPath(); g.arc(W / 2 + 80, 214, 96, 0, Math.PI * 2); g.clip();
        g.drawImage(face, W / 2 - 16, 118, 192, 192);
        g.restore();
        g.strokeStyle = theme.accent; g.lineWidth = 8; g.beginPath(); g.arc(W / 2 + 80, 214, 96, 0, Math.PI * 2); g.stroke();
      }
      g.fillStyle = theme.text; g.font = `700 126px ${display}`; g.textAlign = "center";
      g.fillText(info.hero.name, W / 2, 388, W - 60);
    }
    (info.rows ?? []).slice(0, 5).forEach((h, i) => {
      const y = 172 + i * 70;
      g.fillStyle = i === 0 ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.07)"; g.fillRect(40, y - 31, W - 80, 62);
      g.fillStyle = theme.accent; g.textAlign = "right"; g.font = `700 44px ${display}`; g.fillText(`${i + 1}°`, 140, y + 2);
      tag(h, 170, y, 48);
      g.fillStyle = theme.text; g.textAlign = "left"; g.font = `600 46px ${display}`; g.fillText(h.name, 260, y + 2, W - 320);
    });
    this.texture.needsUpdate = true;
  }
}

const PER_BURST = 110, BURSTS = 16;

function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d");
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.85)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}
const TONES = ["#ff4d6d", "#ffd23f", "#4ade80", "#38bdf8", "#c77dff", "#ffffff", "#ff9f1c"];

export class Fireworks {
  constructor(parent) {
    const n = PER_BURST * BURSTS;
    this.pos = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3);
    this.sparks = Array.from({ length: n }, () => ({ x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, life: 0, c: new THREE.Color() }));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(this.col, 3));
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({ map: dotTexture(), size: 1.5, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.points.frustumCulled = false;
    this.points.visible = false;
    parent.add(this.points);
    this.queue = [];
    this.next = 0;
    this.onBurst = null;
  }

  /** Lanza una tanda repartida en el tiempo: center { x, z }, altura [y0, y0 + rise]. */
  celebrate(center, { count = 16, y0 = 9, rise = 11, spread = 70 } = {}) {
    for (let i = 0; i < count; i++) {
      this.queue.push({
        wait: i * 0.42 + Math.random() * 0.3,
        x: center.x + (Math.random() - 0.5) * spread,
        y: y0 + Math.random() * rise,
        z: center.z + (Math.random() - 0.5) * spread * 0.4,
      });
    }
    this.points.visible = true;
  }

  burst({ x, y, z }) {
    const tone = TONES[(Math.random() * TONES.length) | 0];
    const start = this.next * PER_BURST;
    this.next = (this.next + 1) % BURSTS;
    const speed = 7 + Math.random() * 5;
    for (let i = 0; i < PER_BURST; i++) {
      const s = this.sparks[start + i];
      const a = Math.random() * TAU, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), v = speed * (0.75 + Math.random() * 0.25);
      Object.assign(s, { x, y, z, vx: Math.cos(a) * r * v, vy: u * v, vz: Math.sin(a) * r * v, life: 1 });
      s.c.set(i % 7 ? tone : "#ffffff");
    }
    this.onBurst?.();
  }

  clear() {
    this.queue = [];
    for (const s of this.sparks) s.life = 0;
    this.points.visible = false;
  }

  update(dt) {
    if (!this.points.visible) return;
    this.queue.forEach((q) => (q.wait -= dt));
    this.queue.filter((q) => q.wait <= 0).forEach((q) => this.burst(q));
    this.queue = this.queue.filter((q) => q.wait > 0);
    let alive = this.queue.length > 0;
    this.sparks.forEach((s, i) => {
      if (s.life > 0) {
        alive = true;
        s.life -= dt * 0.6;
        s.vx *= 1 - dt * 1.4; s.vz *= 1 - dt * 1.4; s.vy = s.vy * (1 - dt * 1.4) - 3 * dt;
        s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      }
      const k = Math.max(0, s.life);
      this.pos.set([s.x, k > 0 ? s.y : -50, s.z], i * 3);
      this.col.set([s.c.r * k, s.c.g * k, s.c.b * k], i * 3);
    });
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
    this.points.visible = alive;
  }
}
