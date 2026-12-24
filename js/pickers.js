// Selectores de mundo y de monturas. Todo tiene un valor por defecto, así que
// para largar no hace falta tocarlos.
import { WORLDS } from "./worlds/index.js";
import { MOUNTS } from "./mounts.js";
import { ACCESSORIES } from "./accessories.js";
import { spoken } from "./voice/text.js";
import { icon } from "./controls.js";

const worldArt = (key) => `<img class="thumb" src="assets/worlds/${key}.webp" alt="" />`;
export const mountArt = (key) => `assets/mounts/${key}.webp`;
const herd = (keys) => keys.map((key) => `<img src="${mountArt(key)}" alt="" />`).join("");

const STABLES = [
  { key: "horses", label: "Caballos", art: `<span class="art">${herd(["horse"])}</span>` },
  { key: "zoo", label: "Zoológico", art: `<span class="art herd">${herd(["llama", "trex", "pig"])}</span>` },
  { key: "pick", label: "A elección", art: `<span class="art herd">${herd(["unicorn", "dragon"])}</span>` },
];
const PICKS_KEY = "thr-mounts";
const WORN_KEY = "thr-accessories";
// las etiquetas de los accesorios traen un emoji o una raya por delante
const accessoryName = (key) => spoken(ACCESSORIES[key].label).replace(/^— /, "");

const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch {} },
};

function press(el, attr, value) {
  el.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[attr] === value)));
}

function element(tag, className, html = "") {
  const el = document.createElement(tag);
  el.className = className;
  el.innerHTML = html;
  return el;
}

/**
 * names: () => participantes; isBusy: () => hay carrera en curso; onChange: algo cambió;
 * clothOf(i): el mandil del participante i.
 */
export function createPickers({ names, isBusy, onChange, clothOf }) {
  const $ = (id) => document.getElementById(id);
  const worlds = $("worlds"), stables = $("stables"), list = $("mount-list"), dialog = $("mounts-dialog");
  let world = "classic", stable = "horses", open = null;
  let picks = {};
  try { picks = JSON.parse(store.get(PICKS_KEY)) || {}; } catch {}
  let worn = {};
  try { worn = JSON.parse(store.get(WORN_KEY)) || {}; } catch {}

  const surprise = `<span class="thumb surprise">${["desert", "neon", "ocean", "candy"].map((k) => `<img src="assets/worlds/${k}.webp" alt="" />`).join("")}${icon("dice")}</span>`;
  worlds.innerHTML = [...Object.values(WORLDS), { key: "random", label: "Sorpresa" }]
    .map((w) => `<button type="button" data-world="${w.key}" title="${w.label}">${w.key === "random" ? surprise : worldArt(w.key)}<span class="name">${w.label}</span></button>`)
    .join("");
  stables.innerHTML = STABLES.map((s) => `<button type="button" data-stable="${s.key}">${s.art}<span class="name">${s.label}</span></button>`).join("");

  const mountOf = (name) => (MOUNTS[picks[name]] ? picks[name] : "horse");
  const wornOf = (name) => (ACCESSORIES[worn[name]] ? worn[name] : "none");

  // una grilla de opciones que recuerda lo elegido para ese nombre
  function options({ name, className, keys, html, chosen, saved, storeKey }) {
    const grid = element("div", `options ${className}`);
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", `${className === "worn" ? "Accesorio" : "Montura"} de ${name}`);
    for (const key of keys) {
      const button = element("button", "", html(key));
      button.type = "button";
      button.dataset.key = key;
      button.setAttribute("aria-pressed", String(key === chosen));
      button.addEventListener("click", () => {
        saved[name] = key;
        store.set(storeKey, JSON.stringify(saved));
        renderList();
        list.querySelector(`[aria-label="${grid.getAttribute("aria-label")}"] [data-key="${key}"]`)?.focus();
        onChange();
      });
      grid.append(button);
    }
    return grid;
  }

  function row(name, i) {
    const item = element("li", "");
    const mount = mountOf(name), accessory = wornOf(name), [bg, fg] = clothOf(i);
    const head = element("button", "mount-row", `<span class="cloth" style="background:${bg};color:${fg}">${i + 1}</span><span class="who"></span><small>${MOUNTS[mount].label}${accessory === "none" ? "" : `<br>${accessoryName(accessory)}`}</small><img src="${mountArt(mount)}" alt="" />${icon("chevron")}`);
    head.type = "button";
    head.querySelector(".who").textContent = name;
    head.setAttribute("aria-expanded", String(open === name));
    head.addEventListener("click", () => {
      open = open === name ? null : name;
      renderList();
      list.children[i]?.querySelector(".mount-row").focus();
    });
    item.append(head);
    if (open !== name) return item;
    const choice = element("div", "mount-choice");
    choice.append(
      options({ name, className: "mounts", keys: Object.keys(MOUNTS), html: (k) => `<img src="${mountArt(k)}" alt="" />${MOUNTS[k].label}`, chosen: mount, saved: picks, storeKey: PICKS_KEY }),
      options({ name, className: "worn", keys: Object.keys(ACCESSORIES), html: accessoryName, chosen: accessory, saved: worn, storeKey: WORN_KEY }),
    );
    item.append(choice);
    return item;
  }

  function renderList() {
    if (stable !== "pick") return;
    list.replaceChildren(...names().map(row));
  }

  function set(next) {
    world = next.world === "random" || WORLDS[next.world] ? next.world : world;
    stable = STABLES.some((s) => s.key === next.stable) ? next.stable : stable;
    press(worlds, "world", world);
    press(stables, "stable", stable);
    renderList();
  }

  function onClick(el, attr, storeKey, after) {
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || isBusy()) return;
      set({ [attr]: b.dataset[attr] });
      store.set(storeKey, b.dataset[attr]);
      onChange();
      after?.(b.dataset[attr]);
    });
  }
  onClick(worlds, "world", "thr-world");
  onClick(stables, "stable", "thr-stable", (key) => {
    if (key !== "pick") return;
    open ??= names()[0];
    renderList();
    dialog.showModal();
  });
  set({ world: store.get("thr-world") || "classic", stable: store.get("thr-stable") || "horses" });

  return {
    set,
    renderList,
    get world() { return world; },
    /** Lo elegido, en el formato de la configuración de la carrera. */
    config: () => ({ world, stable, mounts: stable === "pick" ? names().map(mountOf) : [], accessories: stable === "pick" ? names().map(wornOf) : [] }),
    /** Precarga las monturas de un enlace compartido. */
    load(cfg) {
      if (cfg.stable === "pick") cfg.names.forEach((name, i) => { picks[name] = cfg.mounts[i]; worn[name] = cfg.accessories?.[i] ?? "none"; });
      set(cfg);
    },
  };
}
