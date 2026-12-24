// Enlaces compartidos y configuración de la carrera. Sin DOM, para poder probarlo en Node.
import { mulberry32 } from "./rng.js";

export const HOUR_KEYS = ["day", "dusk", "night"];
export const DURATIONS = [20, 30, 45];
export const WORLD_KEYS = ["classic", "xmas", "desert", "moon", "neon", "ocean"];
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
  const cfg = {
    names,
    duration: DURATIONS.includes(+q.get("d")) ? +q.get("d") : 30,
    events: Object.fromEntries(EVENT_KEYS.map((k, i) => [k, chances[i] ?? 0])),
    lastZoom: q.get("u") === "1",
    hour: [...HOUR_KEYS, "random"].includes(hour) ? hour : "day",
    finishReplay: q.get("r") !== "0",
    world: [...WORLD_KEYS, "random"].includes(world) ? world : "classic",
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
  if (!cfg.finishReplay) p.set("r", "0");
  p.set("e", EVENT_KEYS.map((k) => Math.round((cfg.events[k] ?? 0) * 100)).join("-"));
  if (cfg.lastZoom) p.set("u", "1");
  return p;
}
