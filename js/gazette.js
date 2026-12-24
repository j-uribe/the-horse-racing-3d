// La Gaceta del Hipódromo: la portada de diario de cada carrera. Los titulares
// salen de lo que pasó y de la semilla, así que la misma carrera da la misma portada.
import { marginText, LENGTH_M } from "./race.js";
import { mulberry32 } from "./rng.js";
import { planAntics } from "./antics-plan.js";

const W = 1200, H = 1800, PAD = 60, INNER = W - PAD * 2;
const INK = "#1d1a16", SOFT = "#5c554a", RED = "#7b1e2b";
const SERIF = "Georgia, 'Times New Roman', serif";

const QUOTES = [
  "«Se lo dedico a mi avena», declaró.",
  "«Nunca dudé. Bueno, un poquito».",
  "«Corrí pensando en la zanahoria».",
  "«Quiero saludar a mi herradura izquierda».",
  "«El próximo año, sin jinete».",
  "«No leo la prensa, me la como».",
];

const NOTES_BY_ANTIC = {
  rocket: (n) => `Peritos investigan quién le amarró un cohete a ${n}.`,
  balloons: (n) => `${n} devolvió los globos, salvo el rojo.`,
  ufo: (n) => `${n} asegura que en el platillo «sirven buen heno».`,
  banana: (n) => `La cáscara que hizo girar a ${n} será subastada.`,
  flip: (n) => `La voltereta de ${n} ya tiene oferta de un circo.`,
  giant: (n) => `Retiran del casino el hongo que comió ${n}.`,
  tiny: (n) => `${n} recupera su tamaño; la montura, todavía no.`,
  bees: (n) => `El enjambre que siguió a ${n} pide autógrafos.`,
  dog: () => "El perro invasor fue adoptado por la tribuna.",
};

/** Titular, bajada y notas. Función pura: no toca el orden, solo lo cuenta. */
export function story(race, { champion } = {}) {
  const rnd = mulberry32((race.seed ^ 0x9b05688c) >>> 0);
  const pick = (options) => options[Math.floor(rnd() * options.length)];
  const at = (place) => race.horses[race.order[place]];
  const winner = at(0), second = at(1), last = at(race.n - 1);
  const margin = race.margins[1];
  const lengths = margin.dnf ? Infinity : margin.meters / LENGTH_M;
  const w = winner.name;

  let headline;
  if (champion) headline = `¡${champion} es campeón del Gran Premio!`;
  else if (race.photo) headline = pick([`¡Por un pelo! ${w} gana en la fotografía`, `Lupa y delirio: ${w} se lo lleva`, `${w} gana por un suspiro`]);
  else if (lengths > 2.5) headline = pick([`${w} arrasa y deja a todos mirando`, `Paseo triunfal de ${w}`, `¿Alguien vio pasar a ${w}?`]);
  else if (race.rain) headline = pick([`Contra viento y marea, ${w}`, `${w}, gloria a pesar del temporal`]);
  else headline = pick([`${w} se impone con categoría`, `Tarde redonda para ${w}`, `${w} hace historia`, `Nadie pudo con ${w}`]);

  const deck = margin.dnf
    ? `${second.name} no alcanzó a terminar. ${pick(QUOTES)}`
    : `Superó a ${second.name} ${marginText(margin)}. ${pick(QUOTES)}`;

  const notes = [];
  const { collapseHorse, bolterHorse, stumbleHorse, slowHorse } = race.events;
  if (collapseHorse >= 0) notes.push(`Drama en la recta: ${race.horses[collapseHorse].name} se detuvo. El veterinario reporta solo orgullo herido.`);
  if (bolterHorse >= 0) notes.push(`${race.horses[bolterHorse].name} partió como un bólido y pagó la cuenta al final.`);
  if (stumbleHorse >= 0) notes.push(`Tropezón de ${race.horses[stumbleHorse].name}: «había una piedra así de grande».`);
  if (slowHorse >= 0) notes.push(`${race.horses[slowHorse].name} salió tarde: estaba terminando el desayuno.`);
  if (race.cfg?.antics) for (const a of planAntics(race)) notes.push(NOTES_BY_ANTIC[a.type](race.horses[a.horse].name));
  if (!last.collapse) notes.push(`Premio al esfuerzo: ${last.name} llegó al final y ya pide la revancha.`);
  return { headline, deck, notes: notes.slice(0, 5) };
}

function lines(g, text, width) {
  const out = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && g.measureText(next).width > width) { out.push(line); line = word; }
    else line = next;
  }
  return [...out, line];
}

// el ancho más angosto que no agrega líneas: evita dejar una palabra sola
function balance(g, text, width) {
  const count = lines(g, text, width).length;
  let narrow = width;
  while (count > 1 && narrow > width / 2 && lines(g, text, narrow - 20).length === count) narrow -= 20;
  return narrow;
}

function paragraph(g, text, x, y, width, leading) {
  const rows = lines(g, text, width);
  rows.forEach((row, i) => g.fillText(row, x, y + i * leading));
  return y + rows.length * leading;
}

const rule = (g, y, weight = 2) => { g.fillStyle = INK; g.fillRect(PAD, y, INNER, weight); };

// la letra más grande con la que el titular cabe en dos líneas
function headlineSize(g, text) {
  for (let size = 84; size > 48; size -= 4) {
    g.font = `bold ${size}px ${SERIF}`;
    const rows = lines(g, text, INNER);
    if (rows.length <= 2 && rows.every((r) => g.measureText(r).width <= INNER)) return size;
  }
  return 48;
}

// recorta una imagen para llenar el hueco, alineada a la derecha (donde va el ganador)
function cover(g, image, x, y, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const sw = width / scale, sh = height / scale;
  g.drawImage(image, image.width - sw, image.height - sh, sw, sh, x, y, width, height); // abajo están las patas
  g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x, y, width, height);
}

// la foto del ganador, en un recuadro redondo sobre la portada
function inset(g, face, x, y, r) {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip();
  g.filter = "grayscale(1) contrast(1.15)";
  g.drawImage(face, x - r, y - r, r * 2, r * 2);
  g.restore();
  g.strokeStyle = "#f3ecdb"; g.lineWidth = 12; g.beginPath(); g.arc(x, y, r + 5, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 11, 0, Math.PI * 2); g.stroke();
}

export function renderGazette({ race, place, dateText, portrait, strip, champion, face }) {
  const out = document.createElement("canvas");
  out.width = W; out.height = H;
  const g = out.getContext("2d");
  const { headline, deck, notes } = story(race, { champion });
  const winner = race.horses[race.order[0]];

  g.fillStyle = "#f3ecdb"; g.fillRect(0, 0, W, H);
  const grain = mulberry32(race.seed >>> 0);
  g.fillStyle = "rgba(90,70,40,0.07)";
  for (let i = 0; i < 9000; i++) g.fillRect(grain() * W, grain() * H, 2, 2);

  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.font = `bold 84px ${SERIF}`;
  g.fillText("La Gaceta del Hipódromo", W / 2, 128, INNER);
  rule(g, 158, 6); rule(g, 170);
  g.font = `italic 24px ${SERIF}`; g.fillStyle = SOFT;
  g.fillText(`Edición n.º ${race.seed.toString(36).toUpperCase()} · ${place} · ${dateText} · Precio: un terrón de azúcar`, W / 2, 206, INNER);
  rule(g, 224);

  const size = headlineSize(g, headline);
  g.font = `bold ${size}px ${SERIF}`; g.fillStyle = INK;
  let y = paragraph(g, headline, W / 2, 232 + size, balance(g, headline, INNER), size * 1.08) - size * 0.55;
  g.font = `italic 32px ${SERIF}`; g.fillStyle = SOFT;
  y = paragraph(g, deck, W / 2, y + 28, balance(g, deck, INNER - 80), 40) - 16;

  cover(g, portrait, PAD, y, INNER, 440);
  if (face) inset(g, face, PAD + 112, y + 112, 92);
  y += 470;
  g.textAlign = "left"; g.font = `italic 22px ${SERIF}`; g.fillStyle = SOFT;
  g.fillText(`${winner.name}, con el número ${winner.num}, celebra antes de la ducha.`, PAD, y);
  y += 22;
  if (strip) {
    // entera en alto, con las etiquetas; solo se recorta por la izquierda
    const slot = Math.max(150, Math.min(210, (INNER * strip.height) / strip.width));
    cover(g, strip, PAD, y, INNER, slot);
    y += slot + 30;
    g.fillText("La foto de llegada, sin retoques.", PAD, y);
    y += 22;
  }
  rule(g, y, 4);
  y += 46;

  const column = (INNER - 60) / 2, right = PAD + column + 60;
  g.font = `bold 34px ${SERIF}`; g.fillStyle = RED;
  g.fillText("Resultado oficial", PAD, y);
  g.fillText("Desde la pista", right, y);
  const top = y + 44, leading = Math.max(30, Math.min(40, (H - 80 - top) / race.n));
  race.order.forEach((idx, k) => {
    const h = race.horses[idx], row = top + k * leading;
    g.font = `${k ? "" : "bold "}27px ${SERIF}`; g.fillStyle = INK; g.textAlign = "left";
    g.fillText(`${k + 1}°  ${h.name}`, PAD, row, column - 210);
    g.font = `italic 20px ${SERIF}`; g.fillStyle = SOFT; g.textAlign = "right";
    g.fillText(k ? marginText(race.margins[k]) : "ganador", PAD + column, row);
  });
  g.textAlign = "left"; g.font = `24px ${SERIF}`; g.fillStyle = INK;
  let noteY = top;
  for (const note of notes) {
    if (noteY + lines(g, note, column).length * 30 > H - 70) break;
    noteY = paragraph(g, note, right, noteY, column, 30) + 14;
  }
  rule(g, H - 52);
  g.textAlign = "center"; g.font = `italic 19px ${SERIF}`; g.fillStyle = SOFT;
  g.fillText("El orden se sorteó antes de largar, con la misma probabilidad para todos. Lo demás es puro espectáculo.", W / 2, H - 24, INNER);
  return out;
}
