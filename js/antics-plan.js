// Qué locuras pasan en una carrera y cuándo. Sale de la semilla con su propio
// generador y elige competidores sin mirar el orden sorteado: no cambia quién
// gana ni adelanta nada del resultado. Sin DOM, para poder probarlo en Node.
import { mulberry32, shuffle, range } from "./rng.js";

export const ANTICS = {
  rocket: { icon: "🚀", line: (n) => `¡Alguien le amarró un cohete a ${n}!` },
  balloons: { icon: "🎈", line: (n) => `¡${n} sale volando con un manojo de globos!` },
  ufo: { icon: "🛸", line: (n) => `¡Un platillo volador abduce a ${n}! Esto no está en el reglamento.` },
  banana: { icon: "🍌", line: (n) => `¡Cáscara de plátano! ${n} hace un trompo magistral.` },
  flip: { icon: "🤸", line: (n) => `¡Voltereta de ${n}! El jurado pone un diez.` },
  giant: { icon: "🍄", line: (n) => `¡${n} se comió un hongo sospechoso y está gigante!` },
  tiny: { icon: "🔬", line: (n) => `¡${n} se ha encogido! Cuidado con pisarle.` },
  bees: { icon: "🐝", line: (n) => `¡Un enjambre persigue a ${n}!` },
  dog: { icon: "🐕", line: () => "¡Un perro invade la pista y corre a la par!" },
};

export function planAntics(race) {
  const rnd = mulberry32((race.seed ^ 0x1f83d9ab) >>> 0);
  const scale = race.duration / 30;
  const kinds = shuffle(Object.keys(ANTICS), rnd).slice(0, Math.round(2 + rnd() + scale));
  const horses = shuffle([...Array(race.n).keys()], rnd);
  // repartidas entre el 12 % y el 76 % de la carrera: la llegada queda limpia
  const first = race.duration * 0.12, span = race.duration * 0.64;
  return kinds.map((type, k) => {
    const slot = span / kinds.length;
    const dur = Math.min(slot * 1.15, range(rnd, 3.2, 4.2) * Math.max(0.8, scale));
    const t0 = first + slot * k + rnd() * Math.max(0, slot - dur * 0.8);
    return { type, horse: horses[k % horses.length], t0, dur: Math.min(dur, first + span - t0) };
  });
}
