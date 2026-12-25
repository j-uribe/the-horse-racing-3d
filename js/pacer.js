// Cuántos cuadros por segundo vale la pena dibujar: la carrera a 60 (aunque la
// pantalla dé 120) y las escenas quietas a la mitad.
export const LIVE_FPS = 60;
export const CALM_FPS = 30;
export const CELEBRATION_SECONDS = 12; // fuegos y primeros drones del podio, a tope

const SLACK = 2; // ms de holgura para el temblor de requestAnimationFrame

/** Devuelve due(now, fps): ¿toca dibujar en este refresco de la pantalla? */
export function createPacer() {
  let next = 0;
  return (now, fps) => {
    if (now < next - SLACK) return false;
    const interval = 1000 / fps;
    next = now - next > interval ? now + interval : next + interval;
    return true;
  };
}
