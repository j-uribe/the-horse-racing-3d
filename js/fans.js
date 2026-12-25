// La hinchada: cada participante tiene su lienzo en la tribuna, con sus colores.
// Salta más cuando su caballo va adelante y se desinfla si abandona.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { canvasTexture } from "./canvas-texture.js";
import { mergeRigid, mergeScenery, disposeMerged } from "./merge.js";

const WIDTH = 8.6, HEIGHT = 2.42;
// vallas junto a la baranda interior, donde las cámaras de carrera sí miran
const BOARD = { z: -3.4, y: 1.55, scale: 0.55, every: 12, reach: 230 };
const shared = (geometry) => ((geometry.userData.shared = true), geometry);
const CLOTH = shared(new THREE.PlaneGeometry(WIDTH, HEIGHT));
const POLE = shared(new THREE.CylinderGeometry(0.05, 0.05, HEIGHT + 1.2, 6));
const WOOD = new THREE.MeshStandardMaterial({ color: "#7a5a34", roughness: 0.8 });
const SLOGANS = [(n) => `¡VAMOS, ${n}!`, (n) => `¡DALE, ${n}!`, (n) => `${n}, CAMPEÓN`, (n) => `¡TÚ PUEDES, ${n}!`, (n) => `${n} O NADA`, (n) => `¡AGUANTE ${n}!`];

const bannerTexture = (horse, slogan) =>
  canvasTexture(640, 180, (g, w, h) => {
    const [cloth, ink] = horse.cloth;
    g.fillStyle = cloth; g.fillRect(0, 0, w, h);
    g.strokeStyle = ink; g.lineWidth = 10; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
    let size = 92;
    do { g.font = `bold ${size}px Georgia, 'Times New Roman', serif`; size -= 4; } while (g.measureText(slogan).width > w - 70 && size > 30);
    g.fillText(slogan, w / 2, h / 2 + 4);
  });

export class Fans {
  /** parent: la tribuna; from..to: tramo (local) donde se reparten; z0: primera fila. */
  constructor(parent, { from, to, z0 }) {
    this.group = new THREE.Group();
    this.area = { from, to, z0 };
    this.banners = [];
    this.boards = new THREE.Group();
    this.group.add(this.boards);
    parent.add(this.group);
  }

  setRace(horses) {
    this.dispose();
    const { from, to, z0 } = this.area, step = (to - from) / horses.length;
    this.banners = horses.map((horse, i) => {
      const map = bannerTexture(horse, SLOGANS[(i + horse.num) % SLOGANS.length](horse.name.toUpperCase()));
      // con algo de luz propia para que se lean de noche
      const material = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: "#ffffff", emissiveIntensity: 0.3, roughness: 0.8 });
      const sign = new THREE.Group();
      const cloth = new THREE.Mesh(CLOTH, material);
      cloth.rotation.y = Math.PI; // mira hacia la pista
      sign.add(cloth);
      for (const side of [-1, 1]) {
        const pole = new THREE.Mesh(POLE, WOOD);
        pole.position.set((side * WIDTH) / 2, -0.6, 0.05);
        sign.add(pole);
      }
      mergeRigid(sign); // los dos palos
      // se alternan filas para que no queden todos en línea
      const row = 1 + ((i * 3) % 6);
      const y = 0.9 * (row + 1) + 1.9;
      sign.position.set(from + step * (i + 0.5), y, z0 + row * 1.4 - 0.75);
      this.group.add(sign);
      return { sign, y, map, material, phase: i * 1.7 };
    });
    for (let k = 0, x = to - 4; x > to - BOARD.reach; x -= BOARD.every, k++) {
      // dos caras, para que no se lean al revés desde el césped
      for (const turn of [0, Math.PI]) {
        const board = new THREE.Mesh(CLOTH, this.banners[k % horses.length].material);
        board.position.set(x, BOARD.y, BOARD.z + (turn ? -0.02 : 0));
        board.rotation.y = turn;
        board.scale.setScalar(BOARD.scale);
        this.boards.add(board);
      }
    }
    mergeScenery(this.boards);
  }

  /** mood(i): 0 apagado (abandonó), 1 normal, 2 eufórico (va adelante o está en la tarima). */
  update(time, excitement, mood) {
    this.banners.forEach((b, i) => {
      const m = mood(i);
      const energy = m * (0.12 + excitement * 0.55);
      b.sign.position.y = b.y - (m ? 0 : 0.9) + energy * Math.abs(Math.sin(time * (3 + m * 1.6) + b.phase));
      b.sign.rotation.z = m ? Math.sin(time * 2.3 + b.phase) * 0.05 * (1 + excitement * 2) : 0.35;
      b.sign.scale.setScalar(m === 2 ? 1.22 : 1);
    });
  }

  dispose() {
    for (const b of this.banners) { this.group.remove(b.sign); b.map.dispose(); b.material.dispose(); }
    disposeMerged(this.boards);
    this.boards.clear();
    this.banners = [];
  }
}
