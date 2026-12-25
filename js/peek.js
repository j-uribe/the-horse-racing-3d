// Mirar alrededor: arrastrando la pantalla se gira la cámara en cualquier momento.
// El giro se suma solo al dibujar; las cámaras siguen en lo suyo y, al soltar, se vuelve solo.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const HOLD = 3.5; // segundos quieto antes de volver
const UP = new THREE.Vector3(0, 1, 0);

export function createPeek(canvas) {
  let yaw = 0, pitch = 0, idle = 0, held = null;

  canvas.style.touchAction = "pan-y"; // en el teléfono, arrastrar de lado gira; hacia abajo, la página baja
  canvas.style.cursor = "grab";

  canvas.addEventListener("pointerdown", (e) => {
    // la Sala VAR ya tiene su propia cámara libre
    if (canvas.closest(".reviewing")) return;
    held = { x: e.clientX, y: e.clientY, dragged: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!held) return;
    const dx = e.clientX - held.x, dy = e.clientY - held.y;
    if (!held.dragged && Math.hypot(dx, dy) < 6) return;
    held = { x: e.clientX, y: e.clientY, dragged: true };
    yaw -= dx * 0.008;
    pitch = Math.max(-0.35, Math.min(1.1, pitch + dy * 0.005));
    idle = 0;
    canvas.style.cursor = "grabbing";
  });
  const release = () => { if (held) { canvas.style.cursor = "grab"; setTimeout(() => (held = null)); } };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("lostpointercapture", release);
  // soltar después de arrastrar no cuenta como toque (no salta la presentación)
  canvas.addEventListener("click", (e) => { if (held?.dragged) e.stopPropagation(); });
  canvas.addEventListener("dblclick", () => { yaw = pitch = 0; });

  return {
    reset() { yaw = pitch = idle = 0; },

    /** Arrastrando o volviendo a su sitio: conviene dibujar a tope. */
    get moving() { return !!held || Math.abs(yaw) > 1e-3 || Math.abs(pitch) > 1e-3; },

    /**
     * Gira la cámara alrededor de "target" (o sobre sí misma, si va montada) y
     * devuelve la función que la deja como estaba.
     */
    apply(camera, target, inPlace, dt) {
      if (!held) idle += dt;
      if (idle > HOLD) {
        const k = Math.exp(-3 * dt);
        yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)) * k;
        pitch *= k;
      }
      if (Math.abs(yaw) < 1e-3 && Math.abs(pitch) < 1e-3) return () => {};

      const position = camera.position.clone(), turn = camera.quaternion.clone();
      if (inPlace) {
        camera.rotateOnWorldAxis(UP.clone().applyQuaternion(turn), yaw);
        camera.rotateX(-pitch * 0.6);
      } else {
        const arm = camera.position.clone().sub(target);
        const radius = arm.length(), around = Math.atan2(arm.x, arm.z) + yaw;
        const height = Math.max(-0.05, Math.min(1.45, Math.asin(arm.y / radius) + pitch));
        camera.position.set(Math.sin(around) * Math.cos(height), Math.sin(height), Math.cos(around) * Math.cos(height)).multiplyScalar(radius).add(target);
        camera.position.y = Math.max(0.8, camera.position.y);
        camera.lookAt(target);
      }
      camera.updateMatrixWorld();
      return () => {
        camera.position.copy(position);
        camera.quaternion.copy(turn);
        camera.updateMatrixWorld();
      };
    },
  };
}
