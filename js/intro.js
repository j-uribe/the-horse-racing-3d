// Presentación de los competidores antes de largar: ficha de televisión de cada uno.
import { mulberry32, shuffle } from "./rng.js";

const TRAITS = [
  "Desayunó dos kilos de zanahorias.", "Dice su preparador que hoy está para todo.", "Trae barra propia.",
  "Se peinó especialmente para la foto.", "Tomó un café demasiado cargado.", "Prometió un asado si gana.",
  "Estrena chaquetilla.", "Calentó bailando cumbia.", "Su jinete no durmió de los nervios.",
  "Corre mejor cuando hay público.", "Firmó autógrafos antes de entrar.", "Lleva un amuleto bajo la montura.",
  "Llegó en micro al hipódromo.", "Invicto en sus sueños.", "Pidió que no le hablen del último lugar.",
  "Entrenó subiendo el cerro.",
];
const MOUNT_TRAITS = {
  unicorn: "Insiste en que sí existe.",
  zebra: "Ojo: se camufla en los pasos de cebra.",
  cow: "Da leche y también pelea.",
  pig: "Completó el revolcón reglamentario.",
  llama: "Advertencia al rival: escupe.",
  ostrich: "Esconde la cabeza si va al fondo.",
  trex: "Brazos cortos, ambiciones largas.",
  dragon: "Se le ruega no quemar la meta.",
};

/** Una frase por competidor, sin repetir y estable para la misma semilla. */
export function introTraits(race, mounts) {
  const pool = shuffle(TRAITS, mulberry32((race.seed ^ 0x510e527f) >>> 0));
  return race.horses.map((h) => MOUNT_TRAITS[mounts[h.idx]] ?? pool[h.idx % pool.length]);
}

/** Segundos por competidor: toda la presentación dura a lo sumo unos 11 s. */
export const introStep = (n) => Math.max(0.9, Math.min(1.8, 11 / n));
