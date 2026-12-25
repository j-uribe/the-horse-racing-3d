// Comprobación corta antes de cada commit: el sorteo sigue siendo justo, la misma
// semilla reproduce la misma carrera y los enlaces compartidos antiguos abren con
// el mismo orden de llegada.  Uso: node test/check.mjs  (--update regenera la referencia)
import { readFileSync, writeFileSync } from "node:fs";
import { createRace, posAt } from "../js/race.js";
import { planAntics } from "../js/antics-plan.js";
import { Commentator } from "../js/commentary.js";
import { NARRATORS } from "../js/narrators/index.js";
import { addRecord, winTally, LIMIT } from "../js/history.js";
import { story } from "../js/gazette.js";
import { interviews } from "../js/interviews.js";
import { createCup, addResult, table, survivors, isOver } from "../js/championship.js";
import { parseShare, shareParams, resolveHour, resolveWorld, resolveMounts, resolveAccessories, MOUNT_KEYS, ACCESSORY_KEYS } from "../js/share.js";

const GOLDEN = new URL("./golden.json", import.meta.url);
const NAMES = "Ana Benjamín Constanza Diego Elena Felipe Gabi Hugo Inés Juan Karla Luis".split(" ");
const ALL_EVENTS = "50-75-40-50";

// enlaces con el formato que ya circula
const LINKS = [];
for (let k = 0; k < 24; k++) {
  const n = 2 + (k % 11);
  const names = NAMES.slice(0, n).join("|");
  const seed = ((k + 1) * 2654435761 >>> 0).toString(36);
  const d = [20, 30, 45][k % 3];
  const e = k % 2 ? ALL_EVENTS : "0-0-0-0";
  const h = ["day", "dusk", "night", "random"][k % 4];
  LINKS.push(`?p=${encodeURIComponent(names)}&s=${seed}&d=${d}&h=${h}&e=${e}${k % 5 === 0 ? "&u=1" : ""}`);
}

function open(link) {
  const { seed, cfg } = parseShare(link);
  const race = createRace({ names: cfg.names, seed, duration: cfg.duration, events: cfg.events });
  race.cfg = cfg;
  return { seed, cfg, race };
}

const fingerprint = ({ race }) => ({
  order: race.order.join(","),
  finish: race.horses.map((h) => (Number.isFinite(h.finishT) ? h.finishT.toFixed(4) : "dnf")).join(","),
  path: race.horses.map((h) => [3, 9, 15, 21, 27, 33].map((t) => posAt(h, t).toFixed(2)).join("/")).join(","),
  flags: [race.rain, race.photo, ...Object.values(race.events), resolveHour(race)].join(","),
});

const fail = (msg) => { console.error("✗ " + msg); process.exit(1); };
const current = LINKS.map((link) => ({ link, ...fingerprint(open(link)) }));

if (process.argv.includes("--update")) {
  writeFileSync(GOLDEN, JSON.stringify(current, null, 1) + "\n");
  console.log("Referencia regenerada.");
  process.exit(0);
}

const golden = JSON.parse(readFileSync(GOLDEN, "utf8"));
golden.forEach((g, i) => {
  for (const key of ["link", "order", "finish", "path", "flags"]) {
    if (g[key] !== current[i][key]) fail(`cambió "${key}" en ${g.link}`);
  }
});

// misma semilla y configuración → misma carrera, también tras pasar por un enlace nuevo
for (const link of LINKS) {
  const a = open(link);
  const b = open("?" + shareParams(a.seed, a.cfg));
  if (JSON.stringify(fingerprint(a)) !== JSON.stringify(fingerprint(b))) fail(`el enlace no reproduce la carrera: ${link}`);
}

// el orden es uniforme y los imprevistos no lo cambian
const wins = new Map();
const TRIALS = 24000;
for (let s = 0; s < TRIALS; s++) {
  const seed = Math.imul(s + 1, 0x9e3779b1) >>> 0;
  const plain = createRace({ names: NAMES.slice(0, 4), seed });
  const key = plain.order.join("");
  wins.set(key, (wins.get(key) || 0) + 1);
  if (s % 200 === 0) {
    const wild = createRace({ names: NAMES.slice(0, 4), seed, events: { rain: 1, incidents: 1, bolter: 1, collapse: 0 } });
    if (wild.order.join("") !== key) fail("los imprevistos cambiaron el orden");
  }
}
if (wins.size !== 24) fail(`solo salen ${wins.size} de 24 órdenes`);
const chi = [...wins.values()].reduce((a, c) => a + (c - 1000) ** 2 / 1000, 0);
if (chi > 60) fail(`orden no uniforme (chi² = ${chi.toFixed(1)})`);

// mundos y monturas viajan en el enlace y no tocan el orden
const [plain] = LINKS;
for (const extra of ["&w=random&st=zoo", "&w=moon&st=pick&m=8-7-0-3", "&w=neon", "&st=pick&m=0-1&x=1-4-7"]) {
  const a = open(plain + extra), b = open("?" + shareParams(a.seed, a.cfg));
  const look = ({ race }) => [resolveWorld(race), ...resolveMounts(race), ...resolveAccessories(race)].join(",");
  if (look(a) !== look(b)) fail(`el enlace no conserva mundo o monturas: ${extra}`);
  if (a.race.order.join() !== open(plain).race.order.join()) fail(`el aspecto cambió el orden: ${extra}`);
  if (resolveMounts(a.race).some((m) => !MOUNT_KEYS.includes(m))) fail("montura desconocida");
}

// las locuras salen de la semilla, terminan antes de la llegada y no dependen del orden
for (const link of LINKS) {
  const { race } = open(link);
  const plan = planAntics(race);
  if (JSON.stringify(plan) !== JSON.stringify(planAntics(open(link).race))) fail("las locuras no se repiten");
  if (plan.some((a) => a.t0 + a.dur > race.duration * 0.77 || a.horse >= race.n)) fail(`locura fuera de rango: ${link}`);
  if (JSON.stringify(plan) !== JSON.stringify(planAntics({ ...race, order: [...race.order].reverse() }))) fail("las locuras miran el orden");
}

// el diario se puede armar para cualquier carrera y siempre cuenta lo mismo
for (const link of LINKS) {
  const { race } = open(link);
  const page = JSON.stringify(story(race));
  if (page !== JSON.stringify(story(open(link).race)) || page.includes("undefined")) fail(`diario inestable o incompleto: ${link}`);
}

// el relator recorre una carrera entera sin frases rotas, con monturas y accesorios
for (const link of LINKS) {
  const { race } = open(link);
  const looks = { mounts: race.horses.map((_, i) => MOUNT_KEYS[i % MOUNT_KEYS.length]), accessories: race.horses.map((_, i) => ACCESSORY_KEYS[i % ACCESSORY_KEYS.length]) };
  for (const style of Object.keys(NARRATORS)) {
    const comm = new Commentator(race, {}, looks, style);
    const said = [...comm.pre(), comm.winner("por un cuerpo")];
    for (let t = 0; t < race.endT; t += 0.05) said.push(...comm.update(t).map((l) => l.text));
    if (said.some((line) => !line || /undefined|NaN/.test(line))) fail(`relato roto (${style}): ${link}`);
  }
}

// zona mixta: las mismas frases para la misma carrera, sin huecos
for (const link of LINKS) {
  const { race } = open(link);
  const told = interviews(race, planAntics(race));
  if (JSON.stringify(told) !== JSON.stringify(interviews(open(link).race, planAntics(race)))) fail("las declaraciones cambian");
  if (told.some((q) => !q.quote || race.order[q.place - 1] !== q.idx)) fail(`declaración mal puesta: ${link}`);
}

// director de cabina: frases enteras, sin emojis en la voz ni en pantalla, solo lo mayor interrumpe
{
  const { createAnnouncer } = await import("../js/announcer.js");
  const { toSpeech } = await import("../js/voice/text.js");
  const heard = [], shown = [], ends = [];
  let cuts = 0;
  const announcer = createAnnouncer({
    sound: { ctx: null, duck() {} },
    system: { ok: true, say: (text, how, done) => { heard.push(text); ends.push(done); }, stop: () => cuts++ },
    show: (line, text) => shown.push(text),
    cast: () => NARRATORS.classic,
  });
  announcer.enabled = true;
  announcer.say({ text: "🎙️ Ana: «Hola»", pri: 2 });
  announcer.say({ text: "remonta Beto", pri: 2, then: [{ text: "responde Pili", pri: 1, who: "side" }] });
  announcer.say({ text: "cierra Caro", pri: 0 });
  if (heard.length !== 1 || cuts || shown[0] !== "Ana: «Hola»") fail("el relato se pisa o muestra emojis");
  const wait = () => new Promise((done) => setTimeout(done, 300));
  ends[0](); await wait();
  if (heard[1] !== "remonta Beto") fail("el relato perdió la frase en espera");
  ends[1](); await wait();
  if (heard[2] !== "responde Pili" || shown[2] !== "responde Pili") fail("se perdió la respuesta del comentarista");
  announcer.say({ text: "¡Ganó Ana!", pri: 4 });
  if (cuts !== 1 || heard[3] !== "¡Ganó Ana!") fail("el ganador no interrumpe");
  announcer.stop();
  if (toSpeech("🦖 ¡UN T-REX! Faltan 200, va 2°… «ya»") !== "¡UN tiranosaurio! Faltan doscientos, va segundo... ya") fail("la voz lee mal los símbolos: " + toSpeech("🦖 ¡UN T-REX! Faltan 200, va 2°… «ya»"));
}

// voces: cada personaje con la de su género y distinta de su compañero de cabina
{
  const { pickVoice } = await import("../js/voice/system.js");
  for (const [style, { lead, side }] of Object.entries(NARRATORS)) {
    for (const who of [lead, side]) {
      if (!["m", "f"].includes(who.gender)) fail(`${who.name} (${style}) sin género`);
    }
  }

  // voz del sistema, con las listas que entregan Chrome en Mac y un equipo sin hombres
  const es = (names) => names.map((name) => ({ name, lang: "es-MX" }));
  const chrome = es(["Paulina", "Mónica", "Google español de Estados Unidos", "Eddy (español (México))", "Grandpa (español (México))", "Reed (español (México))", "Sandy (español (México))"]);
  const first = pickVoice(chrome, "m"), second = pickVoice(chrome, "m", true);
  if (!/Eddy|Reed/.test(first.voice.name) || !/Eddy|Reed/.test(second.voice.name) || first.voice === second.voice) fail(`hombres mal elegidos: ${first.voice.name}, ${second.voice.name}`);
  if (!/Google|Paulina/.test(pickVoice(chrome, "f").voice.name)) fail("mujer mal elegida");
  if (pickVoice(es(["Microsoft Helena", "Microsoft Pablo"]), "m").voice.name !== "Microsoft Pablo") fail("no reconoce la voz de hombre de Windows");
  const only = pickVoice(es(["Paulina"]), "m");
  if (only.voice.name !== "Paulina" || only.shift >= 1) fail("sin voz de hombre debe bajar el tono");
  if (pickVoice([], "m").shift !== 1) fail("sin lista de voces no se toca el tono");
}

// narración desde la largada: la primera frase sale de inmediato y con la voz de su género
{
  const { createAnnouncer } = await import("../js/announcer.js");
  const heard = [];
  const announcer = createAnnouncer({
    sound: { duck() {} },
    system: { ok: true, say: (text, how) => heard.push(`${how.gender} ${text}`), stop() {} },
    show() {}, cast: () => NARRATORS.classic,
  });
  announcer.enabled = true;
  announcer.say({ text: "Ya casi parten.", pri: 2 });
  if (heard[0] !== "m Ya casi parten.") fail("el relato no parte hablando");
  announcer.stop();
}

// de la voz neuronal que se quitó solo se borra lo suyo
{
  const { forgetNeuralVoice } = await import("../js/voice/cleanup.js");
  const keys = [], caches = [];
  await forgetNeuralVoice(() => ({ removeItem: (key) => keys.push(key) }), () => ({ delete: async (name) => caches.push(name) }));
  if (keys.join() !== "thr-voice-loading" || caches.join() !== "thr-voice-supertonic2-v1") fail(`la limpieza borra de más o de menos: ${keys} ${caches}`);
  await forgetNeuralVoice(() => { throw new Error("sin almacenamiento"); }, () => undefined);
}

// ritmo de dibujo: 60 en pantallas de 60, 120 o 144 Hz, y 30 cuando está quieto
{
  const { createPacer, LIVE_FPS, CALM_FPS } = await import("../js/pacer.js");
  for (const hz of [60, 120, 144]) {
    for (const fps of [LIVE_FPS, CALM_FPS]) {
      const due = createPacer();
      let drawn = 0;
      for (let i = 0; i < hz * 10; i++) if (due(1000 + (i * 1000) / hz + (i % 3) * 0.3, fps)) drawn++;
      if (Math.abs(drawn / 10 - fps) > 1) fail(`a ${hz} Hz dibuja ${drawn / 10} cuadros y no ${fps}`);
    }
  }
}

// el guion: nunca nombra ganador antes de tiempo, ni repite frases, ni nombra mal al puntero
for (const link of LINKS) {
  for (const style of Object.keys(NARRATORS)) {
    const { race } = open(link);
    const make = () => new Commentator(race, {}, {}, style).full();
    const script = make(), end = race.horses[race.order[0]].finishT;
    if (JSON.stringify(script) !== JSON.stringify(make())) fail(`el guion no se repite: ${link}`);
    if (script.some((l, i) => l.t >= end || (i && l.t < script[i - 1].t))) fail(`guion fuera de tiempo: ${link}`);
    if (script.some((l) => l.still && !l.still(l.t))) fail(`frase falsa al nacer (${style}): ${link}`);
    const said = script.map((l) => l.text);
    if (new Set(said).size !== said.length) fail(`frase repetida (${style}): ${link}`);
    // el guion de un tramo no depende de lo que venga después: cambiar el orden futuro no lo toca
    const blind = new Commentator({ ...race, order: [race.order[0], ...race.order.slice(1).reverse()] }, {}, {}, style).full();
    if (JSON.stringify(blind.map((l) => l.text)) !== JSON.stringify(said)) fail(`el guion mira el orden de llegada (${style}): ${link}`);
  }
}

// pista loca: desvío continuo, nada en la partida ni en la llegada, y el enlace la recuerda
{
  const { warp } = await import("../js/obstacles.js");
  let last = warp(0);
  for (let s = 0; s <= 1100; s += 0.05) {
    const now = warp(s);
    if (["ds", "side", "y"].some((k) => Math.abs(now[k] - last[k]) > 0.25)) fail(`la pista loca salta en ${s.toFixed(1)} m`);
    if ((s < 100 || s > 880) && (now.ds || now.side || now.y)) fail(`la pista loca toca la partida o la llegada (${s.toFixed(1)} m)`);
    last = now;
  }
  const on = parseShare("?p=Ana|Beto&s=abc123&t=1").cfg.stunts, off = parseShare("?p=Ana|Beto&s=abc123").cfg.stunts;
  if (on !== true || off !== false) fail("el enlace pierde la pista loca");
}

// lo que está en juego: viaja en el enlace y lee el orden, sin tocarlo
{
  const { stakeHolder } = await import("../js/stake.js");
  const { cfg } = parseShare("?p=Ana|Beto&s=abc123&q=paga%20el%20café&k=last");
  const back = parseShare("?" + shareParams(7, cfg)).cfg.stake;
  if (back.text !== "paga el café" || back.who !== "last") fail("el enlace pierde lo que está en juego");
  if (stakeHolder(back, ["Ana", "Beto"]).name !== "Beto" || stakeHolder({ text: "", who: "last" }, ["Ana"]) !== null) fail("lo que está en juego le toca a quien no es");
}

// libro de registros: sin duplicados, con tope y con la cuenta bien hecha
{
  let records = [];
  for (let i = 0; i < LIMIT + 5; i++) records = addRecord(records, { link: `?${i}`, order: [i % 3 ? "Ana" : "Beto"] });
  records = addRecord(records, records[3]);
  const total = winTally(records).reduce((sum, [, n]) => sum + n, 0);
  if (records.length !== LIMIT || total !== LIMIT || winTally(records)[0][0] !== "Ana") fail("libro de registros mal llevado");
}

// Gran Premio: todos tienen la misma probabilidad de ser campeón
{
  const names = NAMES.slice(0, 5), wins = names.map(() => 0), CUPS = 5000;
  for (let c = 0; c < CUPS; c++) {
    let cup = createCup({ names, total: 3, startWorld: "classic" });
    for (let r = 0; r < 3; r++) cup = addResult(cup, createRace({ names, seed: c * 3 + r + 1, duration: 20, events: {} }).order);
    wins[table(cup)[0].idx]++;
  }
  const expected = CUPS / names.length;
  const spread = wins.reduce((a, w) => a + (w - expected) ** 2 / expected, 0);
  if (spread > 18.5) fail(`el campeonato favorece a alguien (chi² = ${spread.toFixed(1)}): ${wins}`); // p≈0,001 con 4 g.l.
}

// Eliminación: también ahí todos tienen la misma probabilidad de quedar en pie
{
  const names = NAMES.slice(0, 5), wins = names.map(() => 0), CUPS = 5000;
  for (let c = 0; c < CUPS; c++) {
    let cup = createCup({ names, total: 0, startWorld: "classic", knockout: true });
    for (let r = 0; !isOver(cup); r++) {
      const keep = survivors(cup);
      const { order } = createRace({ names: keep.map((i) => names[i]), seed: c * 7 + r + 1, duration: 20, events: {} });
      cup = addResult(cup, order.map((i) => keep[i]));
    }
    if (table(cup)[0].idx !== survivors(cup)[0] || new Set(table(cup).map((row) => row.idx)).size !== names.length) fail("la eliminación arma mal la tabla");
    wins[table(cup)[0].idx]++;
  }
  const spread = wins.reduce((a, w) => a + (w - CUPS / names.length) ** 2 / (CUPS / names.length), 0);
  if (spread > 18.5) fail(`la eliminación favorece a alguien (chi² = ${spread.toFixed(1)}): ${wins}`);
}

console.log(`✓ ${LINKS.length} enlaces iguales, reproducibles y sorteo uniforme (chi² = ${chi.toFixed(1)}, 23 g.l.)`);
