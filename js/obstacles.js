// Pista loca: dónde están los obstáculos y cómo desvían a quien pasa por ellos.
// Es un desvío solo de la imagen (adelante y hacia arriba) en función de los
// metros recorridos: no cambia tiempos, orden ni llegada. Sin DOM ni Three, para
// poder probarlo en Node.
import { DISTANCE } from "./race.js";

const TAU = Math.PI * 2;

// s en metros desde el partidor; todo termina antes de la recta de definición
export const COURSE = {
  hurdles: [115, 162, 755, 822],
  loop: { from: 222, length: 96, height: 25, swing: 27, twist: 13 },
  ring: { at: 392, half: 11, height: 4.6 },
  end: Math.min(DISTANCE - 100, 850),
};
const HURDLE = { half: 6, height: 2.3 };

// salto parabólico de largo 2·half centrado en `at`
function jump(s, at, half, height) {
  const d = (s - at) / half;
  return Math.abs(d) < 1 ? { y: height * (1 - d * d), slope: (-2 * height * d) / half } : null;
}

// el rizo: a la curva del suelo se le suma un vaivén que, en lo alto, va hacia atrás
function looped(s) {
  const { from, length, height, swing, twist } = COURSE.loop;
  const u = (s - from) / length;
  if (u <= 0 || u >= 1) return null;
  const ease = Math.sin(Math.PI * u);
  const ds = swing * Math.sin(TAU * u) * ease;
  const forward = length + swing * (TAU * Math.cos(TAU * u) * ease + Math.PI * Math.sin(TAU * u) * Math.cos(Math.PI * u));
  const y = (height * (1 - Math.cos(TAU * u))) / 2;
  const climb = height * Math.PI * Math.sin(TAU * u);
  // tirabuzón: la subida se abre hacia afuera y la bajada hacia adentro, para que no se crucen
  const side = twist * Math.sin(TAU * u) * ease;
  return { ds, side, y, pitch: Math.atan2(climb, forward), loop: true };
}

const FLAT = { ds: 0, side: 0, y: 0, pitch: 0, loop: false };

/** Desvío a los s metros: { ds, side, y, pitch, loop }. */
export function warp(s) {
  const inLoop = looped(s);
  if (inLoop) return inLoop;
  const { at, half, height } = COURSE.ring;
  const hit = jump(s, at, half, height) ?? COURSE.hurdles.reduce((found, h) => found ?? jump(s, h, HURDLE.half, HURDLE.height), null);
  return hit ? { ds: 0, side: 0, y: hit.y, pitch: Math.atan(hit.slope) * 0.8, loop: false } : FLAT;
}

// el T-Rex suelto: desde dónde aparece (lo usan la escena y el relato)
export const REX = { from: 540, until: 835, gap: 15, size: 5.2 };
