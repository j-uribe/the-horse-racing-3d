// Zona mixta: lo que declaran el ganador, el segundo y el último. La excusa
// depende de lo que de verdad le pasó en la carrera. Sale de la semilla (la
// misma carrera da las mismas frases) y no toca nada del sorteo.
import { mulberry32, range } from "./rng.js";

const BY_ANTIC = {
  rocket: "Yo no puse ese cohete. Tampoco voy a preguntar quién fue.",
  balloons: "Desde arriba la pista se ve preciosa. Lo recomiendo.",
  ufo: "Me abdujeron, me hicieron preguntas y me devolvieron. No quiero hablar de eso.",
  banana: "Había una cáscara de plátano. Exijo una investigación.",
  flip: "La voltereta estaba ensayada. Toda la semana.",
  giant: "Era un hongo de aspecto muy normal, lo juro.",
  tiny: "Por un momento todo se veía enorme. Sobre todo las deudas.",
  bees: "Las abejas eran de la competencia. No tengo pruebas, tampoco dudas.",
};

const WINNER = [
  "Quiero agradecer a mi herradura de la suerte y a nadie más.",
  "Sinceramente, pensé que iba último.",
  "Esto es para mi mamá, que apostó por otro.",
  "No entrené nada. Que quede en acta.",
  "El secreto es desayunar empanada.",
];
const RUNNER_UP = [
  "Segundo es el primero de los que saben perder.",
  "Pido revisión en la Sala VAR. Y otra más.",
  "Me faltó nariz. Literalmente.",
  "Felicito al ganador, entre comillas.",
  "Ya verán en la revancha.",
];
const LAST = [
  "Me distrajo una mariposa preciosa.",
  "Yo venía reservando energías para la próxima carrera.",
  "Fui el único que disfrutó el recorrido completo.",
  "Alguien tenía que cerrar la puerta.",
  "El reloj de mi carrera estaba atrasado.",
  "No perdí: llegué con suspenso.",
];

// lo más notorio que le pasó, si algo le pasó
function excuse(race, antics, idx) {
  const { collapseHorse, stumbleHorse, slowHorse, bolterHorse } = race.events;
  if (idx === collapseHorse) return "Se me acabó la cuerda. Favor no insistir.";
  const antic = antics.find((a) => a.horse === idx && BY_ANTIC[a.type]);
  if (antic) return BY_ANTIC[antic.type];
  if (idx === stumbleHorse) return "Me tropecé con una hormiga. Una hormiga grande.";
  if (idx === slowHorse) return "Se abrió el partidor justo cuando me estaba estirando.";
  if (idx === bolterHorse) return "Salí tan rápido que me pasé de revoluciones.";
  return null;
}

/** @returns [{idx, place, quote}] para el primero, el segundo (si hay tres o más) y el último. */
export function interviews(race, antics = []) {
  const rnd = mulberry32((race.seed ^ 0x5be0cd19) >>> 0);
  const any = (list) => list[Math.floor(range(rnd, 0, list.length))];
  const places = [[0, WINNER], ...(race.n > 2 ? [[1, RUNNER_UP]] : []), [race.n - 1, race.rain ? [...LAST, "Con este barro no corre ni un submarino."] : LAST]];
  return places.map(([k, usual]) => {
    const idx = race.order[k];
    const fallback = any(usual);
    const what = excuse(race, antics, idx);
    return { idx, place: k + 1, quote: (k === 0 && what ? `Gané igual. ${what}` : what) ?? fallback };
  });
}
