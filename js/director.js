// Realizador automático: decide qué toma mostrar en cada momento de la carrera.
import { DISTANCE } from "./race.js";

// rotación de tomas cuando no pasa nada especial (segundos de carrera)
const CYCLE = [
  ["tv", 4.5], ["side", 2.6], ["tv", 3], ["jockey", 2.8], ["tv", 3], ["back", 3],
];
const TOTAL = CYCLE.reduce((sum, [, d]) => sum + d, 0);

/**
 * @returns {{view: string, idx: number|null}} idx: competidor a enfocar (null = puntero)
 */
export function directorShot({ t, leadX, antics, fallback }) {
  if (DISTANCE - leadX < 230) return { view: "tv", idx: null }; // la definición, sin cortes
  // una locura en curso manda: plano corto al afectado
  const antic = antics?.list.find((a) => a.type !== "dog" && t > a.t0 - 0.15 && t < a.t0 + a.dur * 0.82);
  if (antic) return { view: "side", idx: antic.horse };
  let u = t % TOTAL;
  for (const [view, dur] of CYCLE) {
    if (u < dur) return { view, idx: view === "jockey" ? fallback : null };
    u -= dur;
  }
  return { view: "tv", idx: null };
}
