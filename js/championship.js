// Gran Premio: varias carreras seguidas con puntos. Cada carrera se sortea por
// separado y todos los participantes reciben el mismo trato (puntos y desempate
// miran solo los puestos), así que cualquiera puede ser campeón por igual.
import { WORLD_KEYS } from "./share.js";

export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];

// En la eliminación no hay puntos: el último de cada carrera queda fuera.
export const createCup = ({ names, total, startWorld, knockout = false }) =>
  ({ names, total: knockout ? names.length - 1 : total, startWorld, knockout, results: [] });

/** Quiénes siguen en carrera (índices de la lista original). */
export function survivors(cup) {
  const out = cup.knockout ? cup.results.map((r) => r.order[r.order.length - 1]) : [];
  return cup.names.map((_, i) => i).filter((i) => !out.includes(i));
}

/** Cada carrera se corre en el mundo siguiente al anterior. */
export const worldForRound = (cup) =>
  WORLD_KEYS[(Math.max(0, WORLD_KEYS.indexOf(cup.startWorld)) + cup.results.length) % WORLD_KEYS.length];

export const isOver = (cup) => cup.results.length >= cup.total;

export const sameEntry = (cup, names, total, knockout = false) =>
  cup.knockout === knockout && (knockout || cup.total === total) && cup.names.join("\n") === names.join("\n");

/** Puntos de una carrera por competidor; quien no termina no suma. */
export const racePoints = (order, retired = []) =>
  order.reduce((points, idx, place) => {
    points[idx] = retired.includes(idx) ? 0 : POINTS[place] ?? 0;
    return points;
  }, []);

export const addResult = (cup, order, retired = []) => ({ ...cup, results: [...cup.results, { order, retired }] });

// desempate: más triunfos, luego más segundos puestos, etc.; si todo coincide,
// manda el mejor puesto en la última carrera
function compare(a, b) {
  if (a.points !== b.points) return b.points - a.points;
  for (let place = 0; place < a.counts.length; place++) {
    if (a.counts[place] !== b.counts[place]) return b.counts[place] - a.counts[place];
  }
  return a.last - b.last;
}

// eliminación: primero los que siguen (como llegaron la última vez), después los
// eliminados, del último en salir al primero
function standings(cup) {
  const row = (idx, out) => ({ idx, name: cup.names[idx], out });
  const alive = survivors(cup), latest = cup.results[cup.results.length - 1]?.order ?? alive;
  const still = latest.filter((i) => alive.includes(i)).map((i) => row(i, 0));
  const gone = cup.results.map((r, k) => row(r.order[r.order.length - 1], k + 1)).reverse();
  return [...still, ...gone];
}

/** Tabla general, del primero al último. */
export function table(cup) {
  if (cup.knockout) return standings(cup);
  const rows = cup.names.map((name, idx) => ({ idx, name, points: 0, gained: 0, counts: cup.names.map(() => 0), last: 0 }));
  cup.results.forEach(({ order, retired }) => {
    const points = racePoints(order, retired);
    order.forEach((idx, place) => {
      const row = rows[idx];
      row.points += points[idx];
      row.gained = points[idx];
      row.counts[place]++;
      row.last = place;
    });
  });
  return rows.sort(compare);
}
