// Resplandor de cine: las luces, el neón y los fuegos desbordan su halo. Solo se
// usa cuando el ambiente lo pide, y se apaga solo si el equipo no da abasto.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { EffectComposer } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/OutputPass.js";

const BY_HOUR = { day: 0, dusk: 0.3, night: 0.45 };
const SLOW_FRAME = 1 / 38; // por debajo de ~38 cuadros por segundo no vale la pena

export class Glow {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(renderer, target);
    this.composer.addPass(new RenderPass(scene, camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0, 0.5, 0.94);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.scene = scene; this.camera = camera;
    this.strength = 0;
    this.slow = 0; this.tooSlow = false;
  }

  /** worldGlow: brillo propio del mundo, a cualquier hora. */
  setMood(hour, worldGlow = 0) {
    this.strength = Math.max(BY_HOUR[hour] ?? 0, worldGlow);
    this.bloom.strength = this.strength;
    if (!this.strength) this.release(); // de día no ocupa memoria de video
  }

  // three los vuelve a crear solo en el siguiente uso
  release() {
    this.composer.renderTarget1.dispose();
    this.composer.renderTarget2.dispose();
    this.bloom.dispose();
  }

  setSize(width, height, pixelRatio) {
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
  }

  /** calm: se dibuja despacio a propósito, así que eso no cuenta como equipo lento. */
  render(dt, calm = false) {
    if (!this.strength || this.tooSlow) return this.renderer.render(this.scene, this.camera);
    if (!calm) this.slow = dt > SLOW_FRAME ? this.slow + dt : Math.max(0, this.slow - dt);
    if (this.slow > 4) this.tooSlow = true;
    this.composer.render(dt);
  }
}
