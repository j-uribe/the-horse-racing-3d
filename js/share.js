// Enlaces compartidos y configuración de la carrera. Sin DOM, para poder probarlo en Node.
import { cleanStake } from "./stake.js";
import { mulberry32, shuffle } from "./rng.js";

export const HOUR_KEYS = ["day", "dusk", "night"];
export const DURATIONS = [20, 30, 45];
export const WORLD_KEYS = ["classic", "xmas", "desert", "moon", "neon", "ocean", "volcano", "candy"];
export const MOUNT_KEYS = ["horse", "unicorn", "zebra", "cow", "pig", "llama", "ostrich", "trex", "dragon"];
export const ACCESSORY_KEYS = ["none", "crown", "shades", "party", "cape", "moustache", "chain", "bow"];
const EVENT_KEYS = ["rain", "incidents", "bolter", "collapse"];

/** Hora del día de la carrera; "random" se decide con la semilla para que un enlace compartido se vea igual. */
export function resolveHour(race) {
  const h = race.cfg?.hour ?? "day";
  if (h !== "random") return HOUR_KEYS.includes(h) ? h : "day";
  const r = mulberry32((race.seed ^ 0x6a09e667) >>> 0)();
  return ["day", "day", "dusk", "night"][Math.floor(r * 4)];
}

/** Mundo de la carrera; "random" también sale de la semilla. */
export function resolveWorld(race) {
  const w = race.cfg?.world ?? "classic";
  if (w !== "random") return WORLD_KEYS.includes(w) ? w : "classic";
  const r = mulberry32((race.seed ^ 0xbb67ae85) >>> 0)();
  return WORLD_KEYS[Math.floor(r * WORLD_KEYS.length)];
}

/**
 * Montura de cada competidor. cfg.stable: "horses" (todos a caballo), "zoo" (al
 * azar, según la semilla) o "pick" (la de cada uno en cfg.mounts).
 */
export function resolveMounts(race) {
  const { stable = "horses", mounts = [] } = race.cfg ?? {};
  if (stable === "pick") return race.horses.map((h) => (MOUNT_KEYS.includes(mounts[h.idx]) ? mounts[h.idx] : "horse"));
  if (stable !== "zoo") return race.horses.map(() => "horse");
  // se reparten sin repetir mientras alcancen
  const rnd = mulberry32((race.seed ^ 0x3c6ef372) >>> 0);
  const bag = [];
  while (bag.length < race.n) bag.push(...shuffle(MOUNT_KEYS, rnd));
  return bag.slice(0, race.n);
}

/** Accesorio de cada competidor; solo cuando las monturas se eligen a mano. */
export function resolveAccessories(race) {
  const { stable, accessories = [] } = race.cfg ?? {};
  return race.horses.map((h) => (stable === "pick" && ACCESSORY_KEYS.includes(accessories[h.idx]) ? accessories[h.idx] : "none"));
}

/** Lee un enlace compartido (location.search). Devuelve { seed, cfg } o null. */
export function parseShare(search) {
  const q = new URLSearchParams(search);
  if (!q.has("s") || !q.has("p")) return null;
  const names = q.get("p").split("|").map((s) => s.trim()).filter(Boolean).slice(0, 12);
  const seed = parseInt(q.get("s"), 36) >>> 0;
  if (names.length < 2 || !Number.isFinite(seed)) return null;
  const chances = (q.get("e") || "0-0-0-0").split("-").map((x) => Math.min(1, Math.max(0, (+x || 0) / 100)));
  const hour = q.get("h");
  const world = q.get("w");
  const stable = q.get("st");
  const mounts = (q.get("m") || "").split("-").map((i) => MOUNT_KEYS[+i] ?? "horse");
  const accessories = (q.get("x") || "").split("-").map((i) => ACCESSORY_KEYS[+i] ?? "none");
  const cfg = {
    names,
    duration: DURATIONS.includes(+q.get("d")) ? +q.get("d") : 30,
    events: Object.fromEntries(EVENT_KEYS.map((k, i) => [k, chances[i] ?? 0])),
    lastZoom: q.get("u") === "1",
    hour: [...HOUR_KEYS, "random"].includes(hour) ? hour : "day",
    finishReplay: q.get("r") !== "0",
    world: [...WORLD_KEYS, "random"].includes(world) ? world : "classic",
    stable: ["zoo", "pick"].includes(stable) ? stable : "horses",
    antics: q.get("a") !== "0",
    stunts: q.get("t") === "1",
    stake: { text: cleanStake(q.get("q")), who: q.get("k") === "last" ? "last" : "winner" },
    mounts: stable === "pick" ? mounts : [],
    accessories: stable === "pick" ? accessories : [],
  };
  return { seed, cfg };
}

/** Parámetros del enlace que reproduce la misma carrera. */
export function shareParams(seed, cfg) {
  const p = new URLSearchParams();
  p.set("p", cfg.names.join("|"));
  p.set("s", seed.toString(36));
  p.set("d", String(cfg.duration));
  p.set("h", cfg.hour);
  if (cfg.world && cfg.world !== "classic") p.set("w", cfg.world);
  if (cfg.stable && cfg.stable !== "horses") p.set("st", cfg.stable);
  if (cfg.antics === false) p.set("a", "0");
  if (cfg.stunts) p.set("t", "1");
  if (cfg.stake?.text) p.set("q", cfg.stake.text);
  if (cfg.stake?.text && cfg.stake.who === "last") p.set("k", "last");
  if (cfg.stable === "pick") p.set("m", cfg.names.map((_, i) => Math.max(0, MOUNT_KEYS.indexOf(cfg.mounts?.[i]))).join("-"));
  const worn = cfg.stable === "pick" ? cfg.names.map((_, i) => Math.max(0, ACCESSORY_KEYS.indexOf(cfg.accessories?.[i]))) : [];
  if (worn.some(Boolean)) p.set("x", worn.join("-"));
  if (!cfg.finishReplay) p.set("r", "0");
  p.set("e", EVENT_KEYS.map((k) => Math.round((cfg.events[k] ?? 0) * 100)).join("-"));
  if (cfg.lastZoom) p.set("u", "1");
  return p;
}
