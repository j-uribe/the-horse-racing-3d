import { createRace, DISTANCE, LENGTH_M, posAt, speedAt, marginText } from "./race.js";
import { newSeed } from "./rng.js";
import { Scene, HOURS } from "./render.js";
import { parseShare, shareParams, resolveHour, resolveWorld, resolveMounts, resolveAccessories } from "./share.js";
import { WORLDS } from "./worlds/index.js";
import { MOUNTS } from "./mounts.js";
import { createPickers } from "./pickers.js";
import { introTraits, introStep } from "./intro.js";
import { Recorder } from "./recorder.js";
import { Commentator } from "./commentary.js";
import { interviews } from "./interviews.js";
import { faceSrc, faceImage, renderFaceList } from "./faces.js";
import { createStands } from "./stands.js";
import { renderPostcard } from "./postcard.js";
import { planAntics } from "./antics-plan.js";
import { COURSE } from "./obstacles.js";
import { REX } from "./rex.js";
import { createDuel, DUEL_SECONDS } from "./duel.js";
import { cleanStake, stakeHolder } from "./stake.js";
import { LOOKS } from "./looks.js";
import { NARRATORS } from "./narrators.js";
import { Sound, Voice } from "./audio.js";
import { Music } from "./music.js";
import { smooth } from "./math.js";
import { renderGazette } from "./gazette.js";
import { createReview } from "./review.js";
import { addRecord, winTally, loadRecords, saveRecords } from "./history.js";
import { createCup, addResult, table, racePoints, worldForRound, isOver, sameEntry, survivors } from "./championship.js";

const $ = (id) => document.getElementById(id);

const DEFAULT_NAMES = ["Ana", "Benjamín", "Constanza", "Diego", "Elena", "Felipe"];
const STORE_KEY = "gp-orden-names";
const FLYOVER = 4.2; // segundos de sobrevuelo antes de la presentación

let scene;
try {
  scene = new Scene($("track"));
} catch (err) {
  const msg = document.createElement("div");
  msg.className = "webgl-error";
  msg.textContent = "Este navegador no tiene WebGL activo, así que no puede mostrar la carrera en 3D. Prueba con Chrome, Edge o Firefox actualizados.";
  $("screen").appendChild(msg);
  throw err;
}
const sound = new Sound();
scene.fireworks.onBurst = () => sound.firework();
const voice = new Voice();
const music = new Music(sound);
const recorder = new Recorder();
let recStarted = false, resultsShown = false;

let race = null;
let comm = null;
let mode = "idle"; // idle | intro | pre | running | photo | ...
let intro = null; // { mounts, traits, step, idx }
let raceT = 0, modeT = 0, timeScale = 1;
let winnerCalled = false, closeCalled = false, announced = false, lastDecided = false, lastAnnounced = false, preLines = [], preIdx = 0, stuntsCalled = 0, dueled = false, duelUntil = 0, holder = null;
let shared = null;
let lastBoard = 0, hoofAcc = 0, last = performance.now();
let lastTick = { t: -10, pri: 0 };
let strip = null; // fotofinish de la carrera en curso
let cup = null; // Gran Premio en juego
let review = null; // Sala VAR

function photoStrip() {
  if (!strip) strip = scene.photoFinish();
  return strip;
}

// ---------------------------------------------------------------- entradas
const writtenNames = () => $("names").value.split(/[\n;,]+/).map((s) => s.trim()).filter(Boolean);

function parseNames() {
  return writtenNames()
    .slice(0, 12)
    .map((s) => s.slice(0, 20));
}

function getEvents() {
  const v = (id) => ($(`ev-${id}`).checked ? parseFloat($(`ev-${id}-p`).value) : 0);
  return { rain: v("rain"), incidents: v("inc"), bolter: v("bolt"), collapse: v("col") };
}

const worldOf = (r) => WORLDS[resolveWorld(r)];
let pickers;

function updateNamesHint() {
  const raw = writtenNames();
  const n = Math.min(raw.length, 12);
  const el = $("names-count");
  if (raw.length < 2) { el.textContent = "Necesitas al menos 2 participantes."; el.classList.add("err"); }
  else if (raw.length > 12) { el.textContent = `Máximo 12: correrán los primeros 12 (hay ${raw.length}).`; el.classList.add("err"); }
  else { el.textContent = `${n} participantes inscritos.`; el.classList.remove("err"); }
  const ok = raw.length >= 2;
  $("btn-start").disabled = !ok || isBusy();
  $("btn-start-overlay").disabled = $("btn-surprise").disabled = !ok;
}

const isBusy = () => ["intro", "pre", "running", "bullet", "photo"].includes(mode);

// ---------------------------------------------------------------- HUD
function ticker(text, pri = 1) {
  if (pri < lastTick.pri && performance.now() / 1000 - lastTick.t < 1.6) return;
  lastTick = { t: performance.now() / 1000, pri };
  const old = $("ticker-text");
  const el = old.cloneNode(false);
  el.textContent = text;
  el.classList.toggle("hot", pri >= 3);
  old.replaceWith(el);
  voice.say(text, pri);
}

function toast(msg) {
  const t = $("toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.hidden = true), 2400);
}

function faceHTML(name) {
  const src = faceSrc(name);
  return src ? `<img class="face" src="${src}" alt="" />` : "";
}

// las fotos se ofrecen para los nombres inscritos en este momento
function renderFaces() {
  renderFaceList($("faces-list"), parseNames(), renderFaces, () => toast("No pude leer esa imagen."));
}

function clothHTML(h) {
  return `<span class="cloth" style="background:${h.cloth[0]};color:${h.cloth[1]}">${h.num}</span>`;
}
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function standings(t) {
  return race.horses
    .map((h) => {
      const x = mode === "pre" || mode === "idle" ? 0 : posAt(h, t);
      const out = h.collapse && t > h.collapse.t;
      const done = h.finishT < t;
      const key = out ? 1e9 - x : done ? -1e9 + h.finishT : -x;
      return { h, x, out, done, key };
    })
    .sort((a, b) => (mode === "pre" || mode === "idle" ? a.h.num - b.h.num : a.key - b.key));
}

function updateBoard(t) {
  const list = standings(t);
  const leadX = list[0].x;
  const showGap = mode !== "pre" && mode !== "idle";
  $("board").innerHTML = list
    .map((s, i) => {
      let gap = "";
      if (showGap && i > 0 && !s.out) {
        const g = (leadX - s.x) / LENGTH_M;
        gap = s.done && list[0].done ? "" : `+${g < 10 ? g.toFixed(1) : Math.round(g)}`;
      }
      if (s.out) gap = "retirado";
      return `<li data-idx="${s.h.idx}" class="${s.out ? "out" : ""}${scene.followIdx === s.h.idx ? " followed" : ""}"><span class="pos">${showGap ? i + 1 : ""}</span>${clothHTML(s.h)}<span class="name">${esc(s.h.name)}</span><span class="gap">${gap}</span></li>`;
    })
    .join("");

  const lead = list.find((s) => !s.out) || list[0];
  let dist;
  if (mode === "pre" || mode === "idle") dist = `${DISTANCE} m`;
  else if (lead.x >= DISTANCE) dist = "Llegada";
  else dist = `Faltan ${Math.max(10, Math.ceil((DISTANCE - lead.x) / 10) * 10)} m`;
  $("badge-dist").textContent = dist;
  showOnBigScreen(list, dist);
  const world = worldOf(race);
  $("badge-info").textContent = `${DISTANCE} m · ${world.surface} · ${trackState(race)} · ${HOURS[resolveHour(race)].label} · ${race.n} competidores`;
}

// pantalla gigante del césped interior
const screenTag = (h) => ({ num: h.num, cloth: h.cloth, name: h.name });
function showOnBigScreen(list, dist) {
  if (announced) return;
  const before = mode === "pre" || mode === "idle" || mode === "intro";
  scene.bigScreen.show({
    title: before ? "PRÓXIMA CARRERA" : dist.toUpperCase(),
    subtitle: before ? `${race.n} competidores · ${worldOf(race).label}` : "",
    rows: list.filter((s) => !s.out).map((s) => screenTag(s.h)),
  });
}

// ---------------------------------------------------------------- carrera
const trackState = (r) => (r.rain ? worldOf(r).weather ?? "Pista pesada" : "Pista ligera");

function buildPreview() {
  const names = parseNames();
  if (names.length < 2) return;
  race = createRace({ names, seed: 1, duration: 30, events: {} });
  const hour = $("hour").value;
  const look = pickers.config();
  // el azar recién se conoce al largar: la vista previa usa los valores por defecto
  race.cfg = { ...look, hour: hour === "random" ? "day" : hour, world: look.world === "random" ? "classic" : look.world, stable: look.stable === "zoo" ? "horses" : look.stable };
  scene.reset(race);
  updateBoard(0);
}

// Prepara la próxima carrera del Gran Premio; devuelve null si no está activado.
function nextCupRound() {
  if (!$("opt-cup").checked) { cup = null; return null; }
  const names = parseNames(), knockout = $("cup-total").value === "ko", total = parseInt($("cup-total").value, 10);
  if (names.length < 2) return null;
  if (!cup || isOver(cup) || !sameEntry(cup, names, total, knockout)) {
    const picked = pickers.config().world;
    cup = createCup({ names, total, knockout, startWorld: picked === "random" ? "classic" : picked });
  }
  return { number: cup.results.length + 1, world: worldForRound(cup), keep: knockout ? survivors(cup) : undefined };
}

// la postal se arma justo después de dibujar, mientras el cuadro 3D sigue en memoria
let postcardWanted = false;
function takePostcard() {
  const who = scene.followIdx == null ? "¡Qué carrera!" : `¡Grande, ${race.horses[scene.followIdx].name}!`;
  const world = worldOf(race);
  const page = renderPostcard(scene.canvas, scene.overlay, {
    title: who,
    subtitle: `${world.icon} ${world.label} · segundo ${raceT.toFixed(1)} · carrera n.º ${race.seed.toString(36).toUpperCase()}`,
  });
  sound.shutter();
  showSheet("Postal desde el hipódromo", page, "postal", true);
}

// Sala VAR: se sale del podio para recorrer la carrera y después se vuelve a él
function openReview() {
  const podium = scene.podiumOrder, trophy = scene.trophy.visible;
  if (recorder.recording) recorder.stop().then(() => { $("btn-video").disabled = false; });
  scene.stopPodium();
  mode = "review";
  $("results").hidden = true; $("btn-reopen").hidden = true;
  $("board").style.visibility = "";
  review.restore = () => { scene.startPodium(podium); scene.trophy.visible = trophy; };
  review.open(race);
}

function closeReview() {
  if (mode !== "review") return;
  review.close();
  mode = "podium";
  raceT = race.endT;
  review.restore();
  showPodiumResults();
}

function startRace(seed, cfg, round) {
  let names = cfg?.names ?? parseNames();
  if (names.length < 2) { toast("Necesitas al menos 2 participantes."); return; }
  const duration = cfg?.duration ?? parseInt($("duration").value, 10);
  const events = cfg?.events ?? getEvents();
  const lastZoom = cfg?.lastZoom ?? $("opt-last").checked;
  const hour = cfg?.hour ?? $("hour").value;
  const finishReplay = cfg?.finishReplay ?? $("opt-finish").checked;
  const look = cfg ? { world: cfg.world, stable: cfg.stable, mounts: cfg.mounts, accessories: cfg.accessories } : pickers.config();
  const antics = cfg?.antics ?? $("opt-antics").checked;
  const stunts = cfg?.stunts ?? $("opt-stunts").checked;
  const stake = cfg?.stake ?? { text: cleanStake($("stake-text").value), who: $("stake-who").value };
  if (round) look.world = round.world;
  if (round?.keep) {
    // en la eliminación solo corren los que siguen, cada uno con su montura
    const kept = (list) => list && round.keep.map((i) => list[i]);
    names = kept(names);
    look.mounts = kept(look.mounts);
    look.accessories = kept(look.accessories);
  }

  sound.init();
  sound.setMuted(!$("opt-sound").checked);
  music.enabled = $("opt-music").checked;
  music.stop();
  voice.stop();

  if (mode === "review") review.close();
  race = createRace({ names, seed, duration, events });
  race.cfg = { names, duration, events, lastZoom, hour, finishReplay, antics, stunts, stake, ...look };
  recorder.cancel(); recStarted = false; resultsShown = false;
  voice.stop();
  strip = null; $("finish-strip").hidden = true; $("strip-view").hidden = true;
  $("btn-video").disabled = true;
  scene.reset(race);
  race.round = round?.number ?? 0;
  race.keep = round?.keep;
  comm = new Commentator(race, worldOf(race), { mounts: resolveMounts(race), accessories: resolveAccessories(race) }, $("narrator").value);

  modeT = 0; raceT = 0; timeScale = 1;
  winnerCalled = false; closeCalled = false; announced = false; lastDecided = false; lastAnnounced = false;
  stuntsCalled = 0;
  dueled = false; duelUntil = 0; duel.hide();
  holder = null; scene.stakeMessage = null;
  $("board").style.visibility = "";
  $("replay-label").hidden = true;
  preLines = comm.pre(); preIdx = 0;
  const hourLine = { dusk: "Cae la tarde sobre el hipódromo.", night: "Carrera nocturna bajo los focos." }[resolveHour(race)];
  if (hourLine) preLines.splice(1, 0, hourLine);
  if (round) preLines.splice(1, 0, cupLine(round.number));
  lastTick = { t: -10, pri: 0 };

  $("idle").hidden = true;
  $("results").hidden = true;
  $("btn-reopen").hidden = true;
  $("photo-label").hidden = true;
  $("panel").classList.add("locked");
  $("btn-start").disabled = true;
  updateBoard(0);
  sound.bugle();
  if ($("opt-intro").checked) startIntro();
  else mode = "pre";
}

function cupLine(number) {
  if (cup.knockout) return `Eliminación, carrera ${number} de ${cup.total}. Quedan ${cup.names.length - number + 1}: ¡el último se va!`;
  const title = `Gran Premio, carrera ${number} de ${cup.total}.`;
  if (number === 1) return `${title} ¡Comienza la disputa por la copa!`;
  const [first] = table(cup);
  return `${title} Encabeza ${first.name} con ${first.points} puntos.`;
}

// ¿Esta carrera cerró el Gran Premio?
const isCupFinal = () => race.round > 0 && race.round === cup?.total;

// suma el resultado una sola vez, al llegar al podio
function scoreCupRound() {
  if (!cup || race.round !== cup.results.length + 1) return;
  const retired = race.order.filter((i) => race.horses[i].collapse);
  const original = (i) => race.keep?.[i] ?? i; // en la eliminación corren menos que la lista
  cup = addResult(cup, race.order.map(original), retired.map(original));
}

// en un Gran Premio lo que está en juego se define con la tabla final
function pickHolder(final) {
  if (race.round && !final) return null;
  const ranking = race.round ? table(cup).map((r) => r.name) : race.order.map((i) => race.horses[i].name);
  return stakeHolder(race.cfg.stake, ranking);
}

// en la eliminación, cada carrera (salvo que ya haya algo en juego) dice quién se va
function pickOut(final) {
  if (!race.round || !cup?.knockout || (final && race.cfg.stake?.text)) return null;
  return { name: race.horses[race.order[race.n - 1]].name, text: "queda fuera", icon: "💀" };
}

const stakeText = () => `${holder.icon ?? "🎯"} ${holder.name}: ${holder.text}`;

// anota el sorteo en el libro de registros
function record() {
  saveRecords(addRecord(loadRecords(), { when: Date.now(), link: `?${shareParams(race.seed, race.cfg)}`, order: race.order.map((i) => race.horses[i].name) }));
  showHistory();
}

function showHistory() {
  const records = loadRecords();
  $("history-summary").textContent = records.length ? `${records.length} ${records.length === 1 ? "sorteo" : "sorteos"} en este navegador` : "todavía no hay sorteos";
  $("history-tally").textContent = records.length > 1 ? `Triunfos: ${winTally(records).slice(0, 6).map(([name, n]) => `${name} ${n}`).join(" · ")}` : "";
  $("history-clear").hidden = !records.length;
  $("history-list").innerHTML = records.map((r) => {
    const when = new Date(r.when).toLocaleString("es", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    return `<li><small>${when} · <a href="${esc(r.link)}">volver a verla</a></small>${r.order.map((name, k) => `${k + 1}. ${esc(name)}`).join("  ")}</li>`;
  }).join("");
}

function startIntro() {
  const mounts = resolveMounts(race);
  intro = { mounts, traits: introTraits(race, mounts), step: introStep(race.n), idx: -1 };
  mode = "intro"; modeT = 0;
  $("screen").classList.add("presenting");
  showTitle();
  ticker(`Bienvenidos al hipódromo: hoy se corre en ${worldOf(race).label}.`, 2);
}

function setIntroCard(className, html) {
  const card = $("intro-card").cloneNode(false);
  card.className = className;
  card.innerHTML = html;
  card.hidden = false;
  $("intro-card").replaceWith(card);
}

// rótulo de apertura, sobre el vuelo de la cámara
function showTitle() {
  const world = worldOf(race);
  const series = race.round ? `${cup.knockout ? "Eliminación" : "Gran Premio"} · carrera ${race.round} de ${cup.total}` : "Hoy en el hipódromo";
  setIntroCard("intro-card title-card", `<p class="kicker">${series}</p><h3>${world.icon} ${world.label}</h3><p>${DISTANCE} m · ${world.surface} · ${trackState(race)} · ${HOURS[resolveHour(race)].label} · ${race.n} competidores</p>${race.cfg.stake?.text ? `<p><strong>🎯 En juego: ${esc(race.cfg.stake.text)}</strong></p>` : ""}`);
}

const flying = () => mode === "intro" && modeT < FLYOVER;

function showRunner(i) {
  intro.idx = i;
  scene.present(i);
  const h = race.horses[i], m = MOUNTS[intro.mounts[i]];
  setIntroCard("intro-card", `${clothHTML(h)}<p class="kicker">Competidor ${i + 1} de ${race.n}</p><h3>${esc(h.name)}</h3><p class="intro-mount">${m.icon} ${m.label}</p><p class="intro-trait">${intro.traits[i]}</p>`);
  ticker(`Con el número ${h.num}, ${h.name}.`, 2);
  sound.animal(intro.mounts[i]);
}

function endIntro() {
  if (mode !== "intro") return;
  intro = null;
  scene.present(null);
  $("intro-card").hidden = true;
  $("screen").classList.remove("presenting");
  mode = "pre"; modeT = 0;
  lastTick = { t: -10, pri: 0 };
}

// ¿Habrá repetición del último lugar?
const lastReplay = () =>
  race.cfg.lastZoom && race.n >= 3 && !race.horses[race.order[race.n - 1]].collapse;
const lastPair = () => [race.horses[race.order[race.n - 2]], race.horses[race.order[race.n - 1]]];

const BULLET_SECONDS = 2.8;

// el ganador ya cruzó: a la fotografía si fue por poco; si no, se canta
function crossLine() {
  if (!race.photo) { announceWinner(); afterWinner(); return; }
  mode = "photo"; modeT = 0;
  music.stop(0.3);
  showPhoto("FOTOGRAFÍA", "Revisando la llegada…");
  $("finish-strip").replaceChildren(photoStrip());
  $("finish-strip").hidden = false;
  $("badge-dist").textContent = "Llegada";
  ticker("¡Cruzan juntos el disco! Hay que esperar la fotografía…", 3);
}

function announceWinner() {
  announced = true;
  music.stop(1.2);
  sound.animal(resolveMounts(race)[race.order[0]]);
  if (!lastReplay()) $("board").style.visibility = "";
  const [a, b, c] = race.order.map((i) => race.horses[i]);
  const m = marginText(race.margins[1]);
  let text = comm.winner(m);
  if (b && !b.collapse) text += ` Segundo, ${b.name}${c && !c.collapse ? `; tercero, ${c.name}` : ""}.`;
  ticker(text, 4);
  scene.bigScreen.show({ title: "¡GANADOR!", hero: screenTag(a) });
  scene.fireworks.celebrate({ x: -15, z: -55 });
  scene.fireworks.celebrate({ x: -95, z: -5 }, { count: 10, y0: 6, rise: 8, spread: 40 }); // al fondo de la recta
  sound.cheer();
}

const finishReplayOn = () => race.cfg.finishReplay;

function afterWinner() {
  if (!lastReplay() && !finishReplayOn()) return;
  if (lastReplay()) $("board").style.visibility = "hidden"; // no revelar al último antes de la repetición
  mode = "follow"; modeT = 0;
}

function afterFollow() {
  if (finishReplayOn()) startFinishReplay();
  else startReplay();
}

function setReplayLabel(text) {
  $("replay-label").querySelector("small").textContent = text;
  $("replay-label").hidden = false;
}

// repetición de la llegada desde el frente, en cámara lenta
function startFinishReplay() {
  const w = race.horses[race.order[0]];
  mode = "headon"; modeT = 0;
  raceT = Math.max(0, w.finishT - 2.6 * (race.duration / 30));
  timeScale = 0.5;
  scene.particles = [];
  scene.snap = true;
  setReplayLabel("La llegada");
  $("badge-dist").textContent = "Repetición";
  ticker("Repetición: así fue la llegada.", 3);
}

function startReplay() {
  const [a] = lastPair();
  mode = "replay"; modeT = 0;
  raceT = Math.max(0, a.finishT - 2.6 * (race.duration / 30));
  timeScale = 0.6;
  scene.particles = [];
  scene.snap = true;
  setReplayLabel("Lucha por el último lugar");
  $("badge-dist").textContent = "Repetición";
  ticker("Repetición: así se definió el último lugar.", 3);
}

function announceLast() {
  lastAnnounced = true;
  const [a, b] = lastPair();
  const m = marginText(race.margins[race.n - 1]);
  ticker(`Último lugar para ${b.name}: ${a.name} lo superó ${m}.`, 4);
}

function finish() {
  mode = "podium"; modeT = 0;
  $("replay-label").hidden = true;
  $("photo-label").hidden = true;
  $("board").style.visibility = "";
  const lastH = race.horses[race.order[race.n - 1]];
  if (race.cfg.lastZoom && lastH.collapse) ticker(`Último lugar para ${lastH.name}, que no terminó la carrera.`, 2);
  else {
    const top = race.order.slice(0, 3).map((i, k) => `${k + 1}° ${race.horses[i].name}`).join(" · ");
    ticker(`Podio: ${top}`, 2);
  }
  record();
  scoreCupRound();
  const final = isCupFinal();
  holder = pickHolder(final) ?? pickOut(final);
  scene.stakeMessage = holder && [holder.name, holder.text];
  if (holder) ticker(stakeText(), 4);
  if (final && !cup.knockout) crownChampion();
  else scene.startPodium();
  if (final && cup.knockout) {
    scene.bigScreen.show({ title: "¡EL ÚLTIMO EN PIE!", hero: screenTag(race.horses[race.order[0]]) });
    ticker(`¡${race.horses[race.order[0]].name} es el último en pie!`, 4);
  }
  scene.trophy.visible = final;
  scene.fireworks.celebrate({ x: scene.podium.position.x, z: scene.podium.position.z - 25 }, { count: final ? 30 : 14, y0: 5, rise: 7, spread: 36 });
  $("badge-dist").textContent = final ? "Campeón" : "Podio";
  sound.fanfare();
  $("panel").classList.remove("locked");
  $("btn-start").textContent = nextLabel();
  $("btn-new").textContent = nextLabel();
  updateNamesHint();
}

const nextLabel = () => {
  if (!race.round || !cup) return "Nueva carrera";
  return isOver(cup) ? (cup.knockout ? "Nueva eliminación" : "Nuevo Gran Premio") : `Carrera ${cup.results.length + 1} de ${cup.total} ▸`;
};

// al cerrar el Gran Premio suben al podio los tres primeros de la tabla
function crownChampion() {
  const rows = table(cup);
  const champion = race.horses[rows[0].idx];
  scene.startPodium(rows.map((r) => r.idx));
  scene.bigScreen.show({ title: "¡CAMPEÓN!", hero: screenTag(champion) });
  ticker(`¡${champion.name} gana el Gran Premio con ${rows[0].points} puntos!`, 4);
  sound.cheer();
}

function showCupTable() {
  const box = $("cup-table");
  box.hidden = !race.round || !cup;
  if (box.hidden) return;
  if (cup.knockout) return showKnockout(box);
  // una repetición muestra la tabla vigente sin volver a sumar
  const done = cup.results.length, final = isOver(cup);
  const gained = race.round === done ? racePoints(cup.results[done - 1].order, cup.results[done - 1].retired) : [];
  const rows = table(cup).map((r, k) =>
    `<li><span>${final && k === 0 ? "🏆" : `${k + 1}°`}</span><span>${esc(r.name)}</span><span class="gained">${gained[r.idx] ? `+${gained[r.idx]}` : ""}</span><span class="total">${r.points}</span></li>`);
  box.innerHTML = `<h3>${final ? `Campeón del Gran Premio: ${esc(table(cup)[0].name)}` : `Gran Premio · tras ${done} de ${cup.total}`}</h3><ol>${rows.join("")}</ol>`;
}

function showKnockout(box) {
  const final = isOver(cup), left = survivors(cup).length;
  const rows = table(cup).map((r, k) =>
    `<li><span>${final && k === 0 ? "🏆" : r.out ? "💀" : "🏇"}</span><span>${esc(r.name)}</span><span class="gained"></span><span class="total">${r.out ? `carrera ${r.out}` : final ? "campeón" : "sigue"}</span></li>`);
  box.innerHTML = `<h3>${final ? `El último en pie: ${esc(table(cup)[0].name)}` : `Eliminación · quedan ${left}`}</h3><ol>${rows.join("")}</ol>`;
}

// zona mixta: las declaraciones quedan en la tarjeta y van pasando por el relato
let quotes = [], quoteIdx = 0;
const quoteLine = (q) => `🎙️ ${race.horses[q.idx].name} (${q.place}°): «${q.quote}»`;

function showInterviews() {
  quotes = interviews(race, race.cfg.antics === false ? [] : planAntics(race));
  quoteIdx = 0;
  $("interviews-list").innerHTML = quotes.map((q) => `<li><strong>${q.place}° ${esc(race.horses[q.idx].name)}</strong> «${esc(q.quote)}»</li>`).join("");
}

function showPodiumResults() {
  resultsShown = true;
  $("board").style.visibility = "hidden"; // que no tape el podio
  const side = $("screen").clientWidth > 760;
  $("results").classList.toggle("side", side);
  scene.podiumShift = side ? 0.27 : 0;
  showResults();
}

// hoja a pantalla completa (fotofinish o diario), con descarga
let sheet = null;
function showSheet(title, image, suffix, paper = false) {
  sheet = { image, suffix };
  $("sheet-title").textContent = title;
  $("strip-view").classList.toggle("paper", paper);
  $("strip-image").replaceChildren(image);
  $("strip-view").hidden = false;
  $("strip-view").scrollTop = 0;
  $("strip-image").scrollLeft = $("strip-image").scrollWidth; // la foto se parte por el ganador
}

const showStrip = () => showSheet("Foto de llegada", photoStrip(), "fotofinish");

function showPaper() {
  const champion = isCupFinal() ? table(cup)[0].name : undefined;
  const page = renderGazette({
    race, champion, strip: photoStrip(), portrait: scene.portrait(race.order[0]), face: faceImage(race.horses[race.order[0]].name),
    place: worldOf(race).label, dateText: new Date().toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" }),
  });
  showSheet("Edición extra", page, "diario", true);
}

function downloadSheet() {
  sheet.image.toBlob((blob) => {
    save(blob, `the-horse-racing-${race.seed.toString(36)}-${sheet.suffix}.png`);
    toast("Imagen descargada.");
  });
}

function save(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function downloadVideo() {
  if (!recorder.blob) return;
  save(recorder.blob, `the-horse-racing-${race.seed.toString(36)}.${recorder.ext}`);
  toast("Video descargado.");
}

function hud() {
  const replay = !$("replay-label").hidden, photo = !$("photo-label").hidden;
  return {
    ticker: $("ticker-text").textContent,
    dist: $("badge-dist").textContent,
    label: replay ? "REPETICIÓN" : photo ? "FOTO" : mode === "podium" ? "PODIO" : "EN VIVO",
  };
}

function showResults() {
  const mounts = resolveMounts(race);
  const rows = race.order.map((idx, k) => {
    const h = race.horses[idx];
    const m = k === 0 ? "ganador" : marginText(race.margins[k]);
    const mount = race.cfg.stable === "horses" || !race.cfg.stable ? "" : ` <span title="${MOUNTS[mounts[idx]].label}">${MOUNTS[mounts[idx]].icon}</span>`;
    return `<li style="animation-delay:${k * 0.07}s"><span class="place">${k + 1}°</span>${clothHTML(h)}<span class="rname">${faceHTML(h.name)}${esc(h.name)}${mount}</span><span class="rmargin">${m}</span></li>`;
  });
  $("results-list").innerHTML = rows.join("");
  $("stake-line").hidden = !holder;
  $("stake-line").textContent = holder ? stakeText() : "";
  $("seed-line").textContent = `Carrera n.º ${race.seed.toString(36).toUpperCase()} · ${trackState(race).toLowerCase()}`;
  showCupTable();
  showInterviews();
  $("results").hidden = false;
}

function orderText() {
  const lines = ["The Horse Racing — resultado oficial", ...race.order.map((i, k) => `${k + 1}. ${race.horses[i].name}`)];
  if (holder) lines.splice(1, 0, stakeText());
  if (race.round && cup) lines.push("", `${cup.knockout ? "Eliminación" : "Gran Premio"} (${cup.results.length} de ${cup.total})`, ...table(cup).map((r, k) => `${k + 1}. ${r.name}${cup.knockout ? (r.out ? ` (fuera en la carrera ${r.out})` : "") : `: ${r.points} puntos`}`));
  return lines.join("\n");
}

function shareURL() {
  const u = new URL(location.href);
  u.hash = "";
  u.search = shareParams(race.seed, race.cfg).toString();
  return u.toString();
}

async function copy(text, okMsg) {
  try { await navigator.clipboard.writeText(text); toast(okMsg); }
  catch {
    const ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); toast(okMsg); } catch { toast("No se pudo copiar."); }
    ta.remove();
  }
}

// ---------------------------------------------------------------- bucle
const ease = (cur, target, k, dt) => cur + (target - cur) * (1 - Math.exp(-k * dt));

function showPhoto(label, sub) {
  const el = $("photo-label");
  el.querySelector("span").textContent = label;
  el.querySelector("small").textContent = sub;
  el.hidden = false;
  sound.shutter();
}

function frame(now) {
  const dtReal = Math.min(0.05, (now - last) / 1000);
  last = now;
  let dtRace = 0;

  if (mode === "intro") {
    modeT += dtReal;
    const i = Math.floor((modeT - FLYOVER) / intro.step);
    if (i >= race.n) endIntro();
    else if (i >= 0 && i !== intro.idx) showRunner(i);
  } else if (mode === "pre") {
    modeT += dtReal;
    if (preIdx < preLines.length && modeT >= preIdx * 1.3) ticker(preLines[preIdx++], 1);
    const preDur = 1.3 * preLines.length + 0.9;
    if (modeT >= preDur) { mode = "running"; sound.bell(); music.play(resolveWorld(race)); }
  } else if (mode === "running") {
    const winner = race.horses[race.order[0]];
    let target = 1;
    if (raceT < winner.finishT) {
      const xs = race.horses.filter((h) => !(h.collapse && raceT > h.collapse.t)).map((h) => posAt(h, raceT)).sort((a, b) => b - a);
      const rem = DISTANCE - xs[0], gap = xs[0] - (xs[1] ?? -99);
      if (rem < 30 && gap < 1.8) target = 0.3;
      if (race.photo && !closeCalled && rem < 45) {
        closeCalled = true;
        $("board").style.visibility = "hidden";
        const [a, b] = [race.horses[race.order[0]], race.horses[race.order[1]]];
        const [p, q] = Math.random() < 0.5 ? [a, b] : [b, a];
        ticker(`¡${p.name} y ${q.name} vienen cabeza a cabeza!`, 3);
      }
    } else target = 1.3;
    if (performance.now() < duelUntil) target = 0.08;
    timeScale = ease(timeScale, target, 5, dtReal);
    let next = raceT + dtReal * timeScale;
    if (!winnerCalled && next >= winner.finishT) {
      winnerCalled = true;
      if (scene.view === "auto") {
        // con la cámara del director, primero el tiempo bala
        next = winner.finishT;
        mode = "bullet"; modeT = 0;
        duel.hide();
        sound.shutter();
      } else crossLine(next = race.photo ? winner.finishT : next);
    }
    dtRace = next - raceT;
    raceT = next;
    for (const l of comm.update(raceT)) ticker(l.text, l.pri);
    callStunts(raceT);
    if (mode === "running" && !winnerCalled) checkDuel(raceT);
    for (const l of scene.antics?.lines(raceT) ?? []) { ticker(l.text, 3); sound.boing(); sound.animal(resolveMounts(race)[l.horse]); }
    if (mode === "running" && raceT >= race.endT) finish();
  } else if (mode === "bullet") {
    modeT += dtReal;
    if (modeT > BULLET_SECONDS) { mode = "running"; crossLine(); }
  } else if (mode === "photo") {
    modeT += dtReal;
    if (modeT > 2.7) {
      $("photo-label").hidden = true;
      $("finish-strip").hidden = true;
      mode = "running";
      announceWinner();
      afterWinner();
    }
  } else if (mode === "follow") {
    // la cámara acompaña al ganador mientras se anuncia; luego corte a la repetición
    modeT += dtReal;
    timeScale = ease(timeScale, 0.7, 4, dtReal);
    dtRace = dtReal * timeScale;
    raceT += dtRace;
    if (modeT > 2.2) afterFollow();
  } else if (mode === "replay") {
    modeT += dtReal;
    const [a, b] = lastPair();
    const rem = DISTANCE - Math.max(posAt(a, raceT), posAt(b, raceT));
    const target = !lastDecided && rem < 25 ? 0.28 : 0.6;
    timeScale = ease(timeScale, target, 5, dtReal);
    let next = raceT + dtReal * timeScale;
    if (!lastDecided && next >= a.finishT) {
      lastDecided = true;
      if (race.photoLast) {
        next = a.finishT;
        mode = "photoLast"; modeT = 0;
        showPhoto("FOTOGRAFÍA", "Definiendo el último lugar…");
        ticker("¡Cruzan juntos! La fotografía define el último lugar…", 3);
      }
    }
    if (!lastAnnounced && !race.photoLast && next >= b.finishT) announceLast();
    dtRace = next - raceT;
    raceT = next;
    if (mode === "replay" && raceT >= b.finishT + 1.4) finish();
  } else if (mode === "headon") {
    modeT += dtReal;
    const w = race.horses[race.order[0]];
    const rem = DISTANCE - posAt(w, raceT);
    timeScale = ease(timeScale, rem < 14 && rem > -3 ? 0.3 : 0.55, 5, dtReal);
    const next = raceT + dtReal * timeScale;
    dtRace = next - raceT;
    raceT = next;
    if (raceT >= w.finishT + 0.9) {
      $("replay-label").hidden = true;
      if (lastReplay()) startReplay(); else finish();
    }
  } else if (mode === "podium") {
    modeT += dtReal;
    if (modeT > 3.2 && recorder.recording) recorder.stop().then(() => { $("btn-video").disabled = false; });
    if (modeT > 3.6 && !resultsShown) showPodiumResults();
    if (quoteIdx < quotes.length && modeT > 6 + quoteIdx * 5) ticker(quoteLine(quotes[quoteIdx++]), 2);
  } else if (mode === "review") {
    dtRace = review.tick(dtReal);
    raceT = review.state.t;
  } else if (mode === "photoLast") {
    modeT += dtReal;
    if (modeT > 2.6) {
      $("photo-label").hidden = true;
      announceLast();
      mode = "replay";
    }
  }

  $("screen").classList.toggle("racing", mode === "running");

  if (race) {
    const frozen = mode === "photo" || mode === "photoLast";
    const podium = mode === "podium";
    if (!frozen && !podium) scene.updateParticles(raceT, dtRace, race.rain);
    const camMode = mode === "pre" || mode === "idle" ? "pre" : "race";
    let cm = camMode, focus = null;
    if (flying()) { cm = "flyover"; focus = modeT / FLYOVER; }
    else if (mode === "intro") cm = "showcase";
    else if (frozen) cm = "photo";
    else if (mode === "bullet") { cm = "bullet"; focus = modeT / BULLET_SECONDS; }
    else if (mode === "follow") { cm = "focus"; focus = [race.horses[race.order[0]]]; }
    else if (mode === "replay") { cm = "focus"; focus = lastPair(); }
    else if (mode === "headon") { cm = "headon"; focus = [race.horses[race.order[0]], race.horses[race.order[1]]]; }
    else if (podium) cm = "podium";
    else if (mode === "review") { cm = "free"; focus = review.state.view; }
    scene.updateCamera(raceT, dtReal, dtRace, cm, focus);
    const replaying = mode === "follow" || mode === "replay" || mode === "photoLast" || mode === "headon" || podium;
    // emoción del público: crece en la recta final y estalla con la llegada
    let excitement = 0.05;
    if (mode === "running" || mode === "bullet" || mode === "photo") {
      const prog = Math.min(1, posAt(race.horses[race.order[0]], raceT) / DISTANCE);
      excitement = winnerCalled ? 1 : 0.1 + 0.85 * smooth(0.55, 1, prog);
    } else if (mode === "follow" || mode === "headon" || mode === "replay" || mode === "photoLast") excitement = 0.85;
    else if (podium) excitement = Math.max(0.35, 1 - modeT * 0.08);
    if (mode === "intro") excitement = 0.5;
    scene.excitement = excitement;

    // grabación: desde unos segundos antes de la llegada hasta el podio
    if (mode === "running" && !recStarted && recorder.supported) {
      const w = race.horses[race.order[0]];
      if (raceT >= w.finishT - 7 * (race.duration / 30)) { recStarted = true; recorder.start(sound.stream()); }
    }

    scene.draw(raceT, { mode: mode === "intro" ? "pre" : camMode, photo: frozen, dtReal, hideMap: replaying || mode === "bullet", noLabels: mode === "headon" || mode === "intro" || mode === "bullet" });
    $("screen").classList.toggle("bullet", mode === "bullet");
    if (recorder.recording) recorder.capture(scene.canvas, scene.overlay, hud());
    if (postcardWanted) { postcardWanted = false; takePostcard(); }

    if (now - lastBoard > 140 && !frozen && !replaying) { lastBoard = now; updateBoard(raceT); }

    // sonido
    if (sound.ctx) {
      let level = 0.08;
      if (mode === "pre" || mode === "intro") level = 0.15;
      if (mode === "follow" || mode === "replay" || mode === "photoLast") level = 0.45;
      else if (mode === "running" || mode === "bullet" || mode === "photo") {
        const prog = Math.min(1, posAt(race.horses[race.order[0]], raceT) / DISTANCE);
        level = winnerCalled ? 0.7 : 0.18 + 0.75 * smooth(0.45, 1, prog);
      }
      if (podium) level = Math.max(0.15, 0.6 - modeT * 0.05);
      sound.crowd(level);
      if ((mode === "running" || mode === "replay" || mode === "review") && dtRace > 0 && raceT < race.endT - 0.8) {
        hoofAcc += dtReal;
        const interval = 0.07 / Math.max(0.3, timeScale);
        while (hoofAcc > interval) {
          sound.hoof(0.2 + 0.25 * Math.random() * scene.cam.z);
          hoofAcc -= interval * (0.6 + 0.8 * Math.random());
        }
      }
    }
  }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- arranque
function onStart() {
  if (mode === "intro") return endIntro();
  if (isBusy()) return;
  if (shared) {
    const s = shared; shared = null;
    $("idle-note").textContent = "Cada orden posible tiene la misma probabilidad.";
    startRace(s.seed, s.cfg);
  } else startRace(newSeed(), undefined, nextCupRound() ?? undefined);
}

// un botón para verlo todo: mundo, monturas, hora y relator al azar (solo por esta vez)
const duel = createDuel($("duel"));
// el color de la chaquetilla, más oscuro, como telón del primer plano
const shade = (hex) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.5 + 18).toString(16).padStart(2, "0")).join("");

// Con la cámara del director, si a la entrada de la meta vienen pegados,
// el tiempo casi se detiene y entran los primeros planos.
function checkDuel(t) {
  if (dueled || scene.view !== "auto") return;
  const order = race.horses.filter((h) => !(h.collapse && t > h.collapse.t)).map((h) => ({ h, x: posAt(h, t) })).sort((a, b) => b.x - a.x);
  const left = DISTANCE - order[0]?.x;
  if (!(left < 115)) return;
  dueled = true;
  if (left < 60 || !order[1] || order[0].x - order[1].x > 2.2) return;
  const close = order.filter((o) => order[0].x - o.x < 3).slice(0, 3);
  duel.show(close.map(({ h }) => ({ portrait: scene.portrait(h.idx, shade(h.cloth[0])), name: h.name, cloth: h.cloth, num: h.num })));
  duelUntil = performance.now() + DUEL_SECONDS * 1000;
  ticker("⚔️ ¡Se miran, se miden! ¡Esto se define ahora!", 3);
  sound.bugle();
}

// el relator avisa cuando el puntero llega a cada obstáculo de la pista loca
const STUNT_CALLS = [
  { at: COURSE.hurdles[0], text: "🚧 ¡Vallas! ¡A saltar se ha dicho!" },
  { at: COURSE.loop.from, text: "🎢 ¡El rizo! ¡Se van todos para arriba!" },
  { at: COURSE.ring.at - 18, text: "🔥 ¡El aro de fuego! ¡Que no se chamusque nadie!" },
  { at: REX.from, text: "🦖 ¡UN T-REX! ¡Se escapó un T-Rex! ¡CORRAN!", roar: true },
  { at: COURSE.hurdles[2], text: "🚧 Últimas vallas antes de la recta final" },
];

function callStunts(t) {
  const next = STUNT_CALLS[stuntsCalled];
  if (!race.cfg.stunts || !next) return;
  if (Math.max(...race.horses.map((h) => posAt(h, t))) < next.at) return;
  stuntsCalled++;
  ticker(next.text, 3);
  if (next.roar) { sound.animal("trex"); setTimeout(() => sound.animal("trex"), 1500); }
  else sound.boing();
}

function surpriseMe() {
  if (isBusy() || mode === "intro") return;
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  shared = null;
  $("idle-note").textContent = "Cada orden posible tiene la misma probabilidad.";
  pickers.set({ world: any(Object.keys(WORLDS).filter((w) => w !== "classic")), stable: "zoo" });
  $("hour").value = any(["day", "dusk", "night"]);
  $("narrator").value = any(Object.keys(NARRATORS));
  voice.style = NARRATORS[$("narrator").value].voice;
  $("opt-stunts").checked = true;
  onStart();
}

function loadShared() {
  const link = parseShare(location.search);
  if (!link) return false;
  const { cfg } = link;
  $("names").value = cfg.names.join("\n");
  $("duration").value = String(cfg.duration);
  $("opt-last").checked = cfg.lastZoom;
  $("hour").value = cfg.hour;
  pickers.load(cfg);
  $("opt-finish").checked = cfg.finishReplay;
  $("opt-antics").checked = cfg.antics;
  $("opt-stunts").checked = cfg.stunts;
  $("stake-text").value = cfg.stake.text;
  $("stake-who").value = cfg.stake.who;
  $("stake").open = !!cfg.stake.text;
  shared = link;
  $("idle-note").textContent = "Carrera compartida: presiona Largar para verla exactamente como fue.";
  return true;
}

function init() {
  pickers = createPickers({
    names: parseNames,
    isBusy,
    onChange: () => {
      shared = null;
      $("idle-note").textContent = "Cada orden posible tiene la misma probabilidad.";
      closeReview();
      if (mode === "podium") { mode = "idle"; $("results").hidden = true; $("btn-reopen").hidden = true; $("board").style.visibility = ""; $("idle").hidden = false; }
      if (mode === "idle") buildPreview();
    },
  });
  if (!loadShared()) {
    let saved = null;
    try { saved = localStorage.getItem(STORE_KEY); } catch {}
    $("names").value = saved || DEFAULT_NAMES.join("\n");
  }
  updateNamesHint();
  pickers.renderList();
  renderFaces();
  buildPreview();

  let deb;
  $("names").addEventListener("input", () => {
    updateNamesHint();
    try { localStorage.setItem(STORE_KEY, $("names").value); } catch {}
    shared = null;
    $("idle-note").textContent = "Cada orden posible tiene la misma probabilidad.";
    clearTimeout(deb);
    deb = setTimeout(() => { pickers.renderList(); renderFaces(); if (mode === "idle") buildPreview(); }, 250);
  });

  $("btn-skip").addEventListener("click", endIntro);
  createStands({ bar: $("stands"), layer: $("stands-layer"), onThrow: (emoji) => (emoji === "🍅" ? sound.boing() : sound.cheer()) });
  $("screen").addEventListener("click", (e) => { if (!e.target.closest("button")) endIntro(); });
  try { if (localStorage.getItem("thr-intro") === "0") $("opt-intro").checked = false; } catch {}
  $("opt-intro").addEventListener("change", (e) => { try { localStorage.setItem("thr-intro", e.target.checked ? "1" : "0"); } catch {} });
  try { if (!shared && localStorage.getItem("thr-antics") === "0") $("opt-antics").checked = false; } catch {}
  try { if (!shared && localStorage.getItem("thr-stunts") === "1") $("opt-stunts").checked = true; } catch {}
  $("opt-stunts").addEventListener("change", (e) => { try { localStorage.setItem("thr-stunts", e.target.checked ? "1" : "0"); } catch {} });
  try {
    if (!shared) {
      const kept = JSON.parse(localStorage.getItem("thr-stake") || "null");
      if (kept?.text) { $("stake-text").value = kept.text; $("stake-who").value = kept.who; $("stake").open = true; }
    }
  } catch {}
  $("stake").addEventListener("input", () => { try { localStorage.setItem("thr-stake", JSON.stringify({ text: $("stake-text").value, who: $("stake-who").value })); } catch {} });
  $("opt-antics").addEventListener("change", (e) => { try { localStorage.setItem("thr-antics", e.target.checked ? "1" : "0"); } catch {} });
  $("btn-start").addEventListener("click", onStart);
  $("btn-start-overlay").addEventListener("click", onStart);
  $("btn-surprise").addEventListener("click", surpriseMe);
  $("btn-new").addEventListener("click", () => { $("results").hidden = true; onStart(); });
  const syncCup = () => ($("cup-total").hidden = !$("opt-cup").checked);
  try {
    $("opt-cup").checked = !shared && localStorage.getItem("thr-cup") === "1";
    const total = localStorage.getItem("thr-cup-total");
    if (["3", "5", "8", "ko"].includes(total)) $("cup-total").value = total;
  } catch {}
  syncCup();
  $("opt-cup").addEventListener("change", (e) => {
    cup = null; syncCup();
    if (mode === "podium") $("btn-start").textContent = $("btn-new").textContent = "Nueva carrera";
    try { localStorage.setItem("thr-cup", e.target.checked ? "1" : "0"); } catch {}
  });
  $("cup-total").addEventListener("change", (e) => {
    cup = null;
    try { localStorage.setItem("thr-cup-total", e.target.value); } catch {}
  });
  // repetir una carrera del Gran Premio conserva su número (y no vuelve a sumar)
  $("btn-replay").addEventListener("click", () => startRace(race.seed, race.cfg, race.round ? { number: race.round, world: race.cfg.world } : undefined));
  $("btn-copy").addEventListener("click", () => copy(orderText(), "Orden copiado."));
  // ocultar la tarjeta para mirar el podio, y volver a abrirla
  const showCard = (open) => {
    $("results").hidden = !open; $("btn-reopen").hidden = open;
    // sin la tarjeta, el podio vuelve al centro
    scene.podiumShift = open && $("results").classList.contains("side") ? 0.27 : 0;
  };
  $("btn-close").addEventListener("click", () => showCard(false));
  $("btn-reopen").addEventListener("click", () => showCard(true));
  $("btn-strip").addEventListener("click", showStrip);
  $("btn-paper").addEventListener("click", showPaper);
  showHistory();
  $("history-clear").addEventListener("click", () => {
    if (!confirm("¿Borrar todos los sorteos guardados en este navegador?")) return;
    saveRecords([]);
    showHistory();
  });
  review = createReview({ scene, onExit: closeReview, isActive: () => mode === "review" });
  $("btn-review").addEventListener("click", openReview);
  $("review-shot").addEventListener("click", () => (postcardWanted = true));
  $("btn-strip-save").addEventListener("click", downloadSheet);
  $("btn-strip-close").addEventListener("click", () => ($("strip-view").hidden = true));
  $("btn-video").hidden = !recorder.supported;
  $("btn-video").addEventListener("click", downloadVideo);
  try {
    if (!shared) {
      const h = localStorage.getItem("thr-hour");
      if (h && ["day", "dusk", "night", "random"].includes(h)) $("hour").value = h;
      if (localStorage.getItem("thr-finish") === "0") $("opt-finish").checked = false;
    }
  } catch {}
  if (mode === "idle") buildPreview();
  $("hour").addEventListener("change", (e) => {
    try { localStorage.setItem("thr-hour", e.target.value); } catch {}
    if (mode === "idle") buildPreview();
  });
  $("opt-finish").addEventListener("change", (e) => { try { localStorage.setItem("thr-finish", e.target.checked ? "1" : "0"); } catch {} });
  $("btn-share").addEventListener("click", async () => {
    const url = shareURL();
    if (navigator.share) {
      try { await navigator.share({ title: "The Horse Racing", text: orderText(), url }); return; } catch (e) { if (e?.name === "AbortError") return; }
    }
    copy(url, "Enlace copiado: quien lo abra verá la misma carrera.");
  });
  try { if (!shared) $("opt-last").checked = localStorage.getItem("thr-last") === "1"; } catch {}
  $("opt-last").addEventListener("change", (e) => { try { localStorage.setItem("thr-last", e.target.checked ? "1" : "0"); } catch {} });
  const setView = (view) => {
    scene.view = view;
    $("views").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
  };
  try {
    const v = localStorage.getItem("thr-view");
    if (["auto", "tv", "close", "back", "jockey", "pov"].includes(v)) setView(v);
    if (localStorage.getItem("thr-labels") === "0") $("opt-labels").checked = false;
  } catch {}
  scene.labels = $("opt-labels").checked;
  $("views").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-view]");
    if (!b) return;
    setView(b.dataset.view);
    try { localStorage.setItem("thr-view", b.dataset.view); } catch {}
  });
  // tocar un nombre de la tabla: las cámaras lo siguen (otra vez para soltarlo)
  $("board").addEventListener("pointerdown", (e) => {
    const row = e.target.closest("li[data-idx]");
    if (!row || mode !== "running") return;
    e.preventDefault();
    const idx = +row.dataset.idx;
    scene.followIdx = scene.followIdx === idx ? null : idx;
    if (scene.followIdx != null && !["close", "jockey", "pov"].includes(scene.view)) setView("close");
    else if (scene.followIdx == null) setView("auto");
    toast(scene.followIdx == null ? "Cámara libre." : `Las cámaras siguen a ${race.horses[idx].name}.`);
    updateBoard(raceT);
  });
  $("opt-labels").addEventListener("change", (e) => {
    scene.labels = e.target.checked;
    try { localStorage.setItem("thr-labels", e.target.checked ? "1" : "0"); } catch {}
  });
  $("opt-sound").addEventListener("change", (e) => sound.setMuted(!e.target.checked));
  try { if (localStorage.getItem("thr-music") === "0") $("opt-music").checked = false; } catch {}
  $("opt-music").addEventListener("change", (e) => {
    music.enabled = e.target.checked;
    if (!e.target.checked) music.stop();
    else if (mode === "running") music.play(resolveWorld(race));
    try { localStorage.setItem("thr-music", e.target.checked ? "1" : "0"); } catch {}
  });
  const narrator = $("narrator");
  narrator.append(...Object.entries(NARRATORS).map(([key, n]) => new Option(n.label, key)));
  try { const saved = localStorage.getItem("thr-narrator"); if (NARRATORS[saved]) narrator.value = saved; } catch {}
  voice.style = NARRATORS[narrator.value].voice;
  narrator.addEventListener("change", () => {
    voice.style = NARRATORS[narrator.value].voice;
    try { localStorage.setItem("thr-narrator", narrator.value); } catch {}
  });
  const look = $("look");
  look.append(...Object.entries(LOOKS).map(([key, l]) => new Option(l.label, key)));
  try { const saved = localStorage.getItem("thr-look"); if (LOOKS[saved]) look.value = saved; } catch {}
  scene.setLook(look.value);
  look.addEventListener("change", () => {
    scene.setLook(look.value);
    try { localStorage.setItem("thr-look", look.value); } catch {}
  });
  $("opt-voice").addEventListener("change", (e) => {
    voice.enabled = e.target.checked;
    if (!voice.ok && e.target.checked) toast("Tu navegador no tiene voz sintetizada.");
    if (!e.target.checked) voice.stop();
  });
  // modo cine: toda la ventana y, si el navegador deja, pantalla completa
  const setCinema = (on) => {
    $("screen").classList.toggle("cinema", on);
    $("btn-cinema").setAttribute("aria-pressed", String(on));
    document.body.style.overflow = on ? "hidden" : "";
    if (on) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  const inCinema = () => $("screen").classList.contains("cinema");
  $("btn-cinema").addEventListener("click", (e) => { e.stopPropagation(); setCinema(!inCinema()); });
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && inCinema()) setCinema(false); });

  document.addEventListener("keydown", (e) => {
    if (e.code === "Escape" && inCinema()) return setCinema(false);
    if (e.code === "KeyF" && !e.target.closest("input, textarea, select")) return setCinema(!inCinema());
    if (e.target !== document.body) return;
    if (mode === "review") {
      if (e.code === "Space") { e.preventDefault(); review.toggle(); }
      if (e.code === "KeyP") postcardWanted = true;
      if (e.code === "ArrowLeft") review.step(-0.25);
      if (e.code === "ArrowRight") review.step(0.25);
      return;
    }
    if (e.code === "Space") { e.preventDefault(); onStart(); }
    const views = { Digit1: "auto", Digit2: "tv", Digit3: "close", Digit4: "back", Digit5: "jockey", Digit6: "pov" };
    if (views[e.code]) $("views").querySelector(`[data-view="${views[e.code]}"]`).click();
  });

  new ResizeObserver(() => scene.resize()).observe($("screen"));
  requestAnimationFrame((t) => { last = t; frame(t); });

  // Para pruebas automatizadas
  window.__gp = { get race() { return race; }, get mode() { return mode; }, get t() { return raceT; }, startRace, scene };
}

init();
