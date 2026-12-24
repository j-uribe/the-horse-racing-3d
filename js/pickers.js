// Selectores de mundo y de monturas del panel. Todo tiene un valor por defecto,
// así que para largar no hace falta tocarlos.
import { WORLDS } from "./worlds/index.js";
import { MOUNTS } from "./mounts.js";

const STABLES = [
  { key: "horses", label: "Caballos", icon: "🐎" },
  { key: "zoo", label: "Zoológico", icon: "🎪" },
  { key: "pick", label: "A elección", icon: "✏️" },
];
const PICKS_KEY = "thr-mounts";

const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch {} },
};

function chips(el, options, attr) {
  el.innerHTML = options.map((o) => `<button type="button" data-${attr}="${o.key}"><span aria-hidden="true">${o.icon}</span>${o.label}</button>`).join("");
}
function press(el, attr, value) {
  el.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[attr] === value)));
}

/**
 * names: () => participantes; isBusy: () => hay carrera en curso; onChange: algo cambió.
 */
export function createPickers({ names, isBusy, onChange }) {
  const $ = (id) => document.getElementById(id);
  const worlds = $("worlds"), stables = $("stables"), list = $("mount-list");
  let world = "classic", stable = "horses";
  let picks = {};
  try { picks = JSON.parse(store.get(PICKS_KEY)) || {}; } catch {}

  chips(worlds, [...Object.values(WORLDS), { key: "random", label: "Sorpresa", icon: "🎲" }], "world");
  chips(stables, STABLES, "stable");

  const mountOf = (name) => (MOUNTS[picks[name]] ? picks[name] : "horse");
  const options = Object.entries(MOUNTS).map(([key, m]) => `<option value="${key}">${m.icon} ${m.label}</option>`).join("");

  function renderList() {
    list.hidden = stable !== "pick";
    if (list.hidden) return;
    list.replaceChildren(...names().map((name) => {
      const row = document.createElement("label");
      const who = document.createElement("span");
      who.textContent = name;
      const select = document.createElement("select");
      select.innerHTML = options;
      select.value = mountOf(name);
      select.addEventListener("change", () => {
        picks[name] = select.value;
        store.set(PICKS_KEY, JSON.stringify(picks));
        onChange();
      });
      row.append(who, select);
      return row;
    }));
  }

  function set(next) {
    world = next.world === "random" || WORLDS[next.world] ? next.world : world;
    stable = STABLES.some((s) => s.key === next.stable) ? next.stable : stable;
    press(worlds, "world", world);
    press(stables, "stable", stable);
    renderList();
  }

  function onClick(el, attr, storeKey) {
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || isBusy()) return;
      set({ [attr]: b.dataset[attr] });
      store.set(storeKey, b.dataset[attr]);
      onChange();
    });
  }
  onClick(worlds, "world", "thr-world");
  onClick(stables, "stable", "thr-stable");
  set({ world: store.get("thr-world") || "classic", stable: store.get("thr-stable") || "horses" });

  return {
    set,
    renderList,
    /** Lo elegido, en el formato de la configuración de la carrera. */
    config: () => ({ world, stable, mounts: stable === "pick" ? names().map(mountOf) : [] }),
    /** Precarga las monturas de un enlace compartido. */
    load(cfg) {
      if (cfg.stable === "pick") cfg.names.forEach((name, i) => (picks[name] = cfg.mounts[i]));
      set(cfg);
    },
  };
}
