// El guionista: mira la carrera paso a paso, como la vería un relator, y decide
// qué vale la pena contar. Solo usa lo que ya pasó en la pista (nunca el orden
// sorteado) hasta que alguien cruza el disco. El mismo sorteo da el mismo guion,
// así el audio se puede preparar antes de que haga falta.
//
// Cada línea: { t, text, pri, who, excite, ttl, still(t) }
//   pri    0 relleno · 1 color · 2 jugada · 3 momento grande · 4 llegada
//   who    "lead" (relator) o "side" (comentarista)
//   excite 0 calma … 3 a gritos
//   still  ¿sigue siendo cierto en el instante t?
import { DISTANCE, LENGTH_M, posAt } from "./race.js";
import { NARRATORS } from "./narrators/index.js";
import { mulberry32 } from "./rng.js";
import { ANTICS, planAntics } from "./antics-plan.js";
import { COURSE, REX } from "./obstacles.js";

export const STEP = 0.05; // segundos de carrera entre miradas

function lengths(meters) {
  const L = meters / LENGTH_M;
  if (L < 0.3) return "apenas una cabeza";
  if (L < 0.75) return "medio cuerpo";
  if (L < 1.25) return "un cuerpo";
  const h = Math.round(L * 2) / 2;
  return `${Number.isInteger(h) ? h : Math.floor(h) + " y medio"} cuerpos`;
}

// lo que se le puede decir a cada montura y a cada accesorio
const MOUNT_CALLS = {
  unicorn: ["El unicornio de {a} va dejando chispas de colores.", "El unicornio de {a} jura que es magia y no dopaje."],
  zebra: ["La cebra de {a} se camufla en las franjas del pasto.", "Rayas al viento: ahí va la cebra de {a}."],
  cow: ["La vaca de {a} muge de puro entusiasmo.", "Suena el cencerro: la vaca de {a} no se rinde."],
  pig: ["El chancho de {a} corre como si hubiera visto barro.", "Qué manera de trotar la del chancho de {a}."],
  llama: ["La llama de {a} amenaza con escupir al que se acerque.", "Elegancia andina: la llama de {a}, con el cuello en alto."],
  ostrich: ["El avestruz de {a} estira el pescuezo, que también cuenta.", "Zancadas enormes del avestruz de {a}."],
  trex: ["El T-Rex de {a} no alcanza las riendas con esos brazos.", "Retumba la pista con el T-Rex de {a}."],
  dragon: ["El dragón de {a} bate las alas. Está prohibido volar.", "Huele a humo cerca del dragón de {a}."],
};
const ACCESSORY_CALLS = {
  crown: ["{a} corre con porte de realeza."],
  shades: ["{a} ni se despeina detrás de esos lentes."],
  party: ["{a} se puso el gorro de fiesta antes de tiempo."],
  cape: ["¡La capa de {a} flamea como de película!"],
  moustache: ["El bigote de {a} marca la diferencia, al menos en estilo."],
  chain: ["{a} brilla con esa cadena de oro."],
  bow: ["{a} luce un moño impecable."],
};
const STUNTS = [
  { at: () => COURSE.hurdles[0], text: "🚧 ¡Vallas! ¡A saltar se ha dicho!" },
  { at: () => COURSE.loop.from, text: "🎢 ¡El rizo! ¡Se van todos para arriba!" },
  { at: () => COURSE.ring.at - 18, text: "🔥 ¡El aro de fuego! ¡Que nadie se chamusque!" },
  { at: () => REX.from, text: "🦖 ¡Un T-Rex! ¡Se escapó un T-Rex! ¡Corran!", roar: true },
  { at: () => COURSE.hurdles[2], text: "🚧 ¡Últimas vallas antes de la recta!" },
];

// cortas: en plena carrera no hay tiempo para frases largas
const ANTIC_CALLS = {
  rocket: ["¡{a} trae un cohete puesto!", "¡Alguien le puso un cohete a {a}!"],
  balloons: ["¡{a} sale volando en globos!", "¡Globos! ¡{a} despega!"],
  ufo: ["¡Un platillo se lleva a {a}!", "¡Están abduciendo a {a}!"],
  banana: ["¡Cáscara de plátano para {a}!", "¡{a} pisa un plátano!"],
  flip: ["¡Voltereta de {a}!", "¡{a} da una vuelta completa!"],
  giant: ["¡{a} está gigante!", "¡{a} comió un hongo y creció!"],
  tiny: ["¡{a} se encogió!", "¡{a} mide un dedal!"],
  bees: ["¡Abejas sobre {a}!", "¡A {a} lo persiguen las abejas!"],
  dog: ["¡Un perro en la pista!", "¡Se metió un perro a correr!"],
};

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key]);

export class Commentator {
  /**
   * looks: { mounts, accessories } de cada competidor. memory: lo que se sabe de
   * sorteos anteriores, { winner, streak, last } (nombres).
   */
  constructor(race, world = {}, looks = {}, style = "classic", memory = {}) {
    this.race = race;
    this.world = world;
    this.looks = looks;
    this.memory = memory;
    this.says = NARRATORS[style] ?? NARRATORS.classic;
    const key = Object.keys(NARRATORS).indexOf(style);
    this.rnd = mulberry32((race.seed ^ 0x2545f491 ^ Math.imul(key + 2, 0x9e3779b1)) >>> 0);
    this.used = new Set();
    this.said = new Set(); // nada se repite en una carrera
    this.once = new Set();
    this.looked = new Set();
    this.busy = 0;
    this.quietSince = 0;
    this.leader = null;
    this.pending = null;
    this.lastLead = -10;
    this.lastCharge = {};
    this.lastDuel = -10;
    this.worst = {}; // peor puesto de cada uno pasada la partida
    this.banters = 0;
    this.antics = race.cfg?.antics === false ? [] : planAntics(race);
    // el favorito del comentarista sale de la semilla, sin mirar el orden
    this.pick = Math.floor(this.rnd() * race.n);
  }

  choose(list) { return list[Math.floor(this.rnd() * list.length)]; }

  // una plantilla que no haya salido en esta carrera, si queda
  template(list) {
    const fresh = list.filter((s) => !this.used.has(s));
    const chosen = this.choose(fresh.length ? fresh : list);
    this.used.add(chosen);
    return chosen;
  }

  text(key, values = {}, side = false) {
    const list = (side ? this.says.sideLines : this.says.lines)[key];
    return fill(this.template(list), values);
  }

  name(i) { return this.race.horses[i].name; }

  field(t) {
    return this.race.horses
      .filter((h) => !(h.collapse && t > h.collapse.t))
      .map((h) => ({ i: h.idx, x: posAt(h, t) }))
      .sort((a, b) => b.x - a.x);
  }

  rank(i, t) { return this.field(t).findIndex((r) => r.i === i); }

  // cuánto tarda en decirse, en segundos
  lasts(text, who = "lead") { return text.length / (13.5 * this.says[who].speed) + 0.25; }

  // ---------------------------------------------------------- antes y después
  /** Líneas de antes de largar. */
  pre() {
    const r = this.race, out = [];
    if (this.world.welcome) out.push(this.world.welcome);
    const { winner, streak, last } = this.memory;
    const here = (name) => name && r.names.includes(name);
    if (here(winner) && streak > 1) out.push(this.text("streak", { a: winner, n: streak }));
    else if (here(last) && this.rnd() < 0.6) out.push(this.text("revenge", { a: last }));
    else if (here(winner) && this.rnd() < 0.6) out.push(this.text("champion", { a: winner }));
    out.push(this.text("pre"));
    if (r.rain) out.push(this.world.rainLine ?? "Pista pesada tras la lluvia de la tarde.");
    return out;
  }

  /** La corazonada del comentarista, para antes de largar. */
  favorite() { return this.text("pick", { a: this.name(this.pick) }, true); }

  cross() { return this.text("cross"); }

  winner(margin) {
    const { order, photo } = this.race;
    return this.text(photo ? "winnerPhoto" : "winner", { a: this.name(order[0]), margin });
  }

  places() {
    const { order, horses } = this.race;
    const [, b, c] = order.map((i) => horses[i]);
    if (!b || b.collapse) return "";
    return c && !c.collapse ? this.text("places", { b: b.name, c: c.name }) : this.text("second", { b: b.name });
  }

  /** Lo que se comenta después del ganador: reacción, memoria y corazonada. */
  afterword() {
    const { order } = this.race, name = this.name(order[0]), out = [];
    const { winner, streak, last } = this.memory;
    if (winner === name) out.push({ who: "lead", text: this.text("again", { n: (streak || 1) + 1, a: name }) });
    else if (last === name) out.push({ who: "lead", text: this.text("redeemed", { a: name }) });
    if (this.once.has("pick")) {
      const hit = this.pick === order[0];
      out.push({ who: "side", text: this.text(hit ? "pickHit" : "pickMiss", { a: this.name(this.pick) }, true) });
    } else out.push({ who: "side", text: this.text("onWin", {}, true) });
    return out;
  }

  lastPlace(a, b, margin) { return this.text("lastPlace", { a, b, margin }); }

  quote(name, quote) { return this.text("quote", { a: name, q: quote }, true); }

  duelShow() { return this.text("duelShow"); }

  // ---------------------------------------------------------- la carrera
  /** Todo el guion de la carrera, de la partida a la llegada del primero. */
  script() {
    const out = [], end = this.race.horses[this.race.order[0]].finishT;
    for (let k = 1; k * STEP < end; k++) out.push(...this.update(k * STEP));
    return out;
  }

  /** Líneas que nacen en el instante t (se llama con t creciente). */
  update(t) {
    const r = this.race, out = [];
    const list = this.field(t);
    const lead = list[0], second = list[1];
    const remaining = DISTANCE - lead.x;
    if (t >= r.horses[r.order[0]].finishT) return out;
    const excite = remaining > 700 ? 0 : remaining > 320 ? 1 : remaining > 110 ? 2 : 3;
    const gap = second ? lead.x - second.x : 99;
    const rankOf = (i) => list.findIndex((o) => o.i === i);

    const say = (text, pri, { who = "lead", ttl = 1.4, still, extra } = {}) => {
      if ((pri < 2.5 && t < this.busy) || this.said.has(text)) return false;
      this.said.add(text);
      out.push({ t, text, pri, who, excite: who === "side" ? Math.min(1, excite) : excite, ttl, still, ...extra });
      // después de cada frase la cabina respira: que se oiga la pista
      const rest = pri >= 2.5 ? 0.35 : 1 + 1.1 * this.rnd();
      this.busy = t + this.lasts(text, who) + rest + (extra?.reply ? this.lasts(extra.reply) : 0);
      return true;
    };
    const free = t >= this.busy;
    // si está por venir un grito de distancia, lo demás espera: lo cuenta ese grito
    const crowded = [320, 205, 105].some((m) => remaining > m - 15 && remaining - m < 40);
    // cada hecho se cuenta una vez; si la cabina está ocupada, se intenta luego
    const event = (id, when, make, pri, opts) => {
      if (this.once.has(id) || !when) return false;
      if (pri < 2.5 && !free) return false;
      this.once.add(id);
      return say(make(), pri, opts);
    };

    // partida
    event("start", t > 0.05, () => this.text("start"), 3, { ttl: 1 });
    const { slowHorse, stumbleHorse, collapseHorse } = r.events;
    if (slowHorse >= 0) event("slow", t > 1.1 && t < 4 && rankOf(slowHorse) >= list.length / 2, () => this.text("slow", { a: this.name(slowHorse) }), 2, { still: (now) => this.rank(slowHorse, now) > 0 });
    const bolter = r.horses.find((h) => h.bolter);
    if (bolter) event("bolt", t > r.duration * 0.09 && t < r.duration * 0.3 && rankOf(bolter.idx) === 0, () => this.text("bolt", { a: bolter.name }), 2, { still: (now) => this.rank(bolter.idx, now) === 0 });

    // momentos que no esperan
    if (stumbleHorse >= 0) {
      const h = r.horses[stumbleHorse];
      event("stumble", t > h.stumbleT + 0.1, () => this.text("stumble", { a: h.name }), 3, { ttl: 1.6, extra: { mood: "shock", tag: "onStumble" } });
    }
    if (collapseHorse >= 0) {
      const h = r.horses[collapseHorse];
      event("collapse", t > h.collapse.t + 0.35, () => this.text("collapse", { a: h.name }), 3, { ttl: 2.5, extra: { mood: "shock" } });
    }
    for (const [k, a] of this.antics.entries()) {
      event(`antic${k}`, t >= a.t0 && !(r.horses[a.horse].collapse && t > r.horses[a.horse].collapse.t),
        () => `${ANTICS[a.type].icon} ${fill(this.choose(ANTIC_CALLS[a.type]), { a: this.name(a.horse) })}`, 2.5,
        { ttl: a.dur * 0.7, extra: { mood: "shock", antic: a.horse } });
    }
    if (r.cfg?.stunts) {
      for (const [k, s] of STUNTS.entries()) event(`stunt${k}`, lead.x >= s.at(), () => s.text, 3, { ttl: 1.2, extra: { roar: s.roar, stunt: true } });
    }

    // quién manda
    if (this.leader === null) {
      if (t > r.duration * 0.12 && list.length > 1) {
        const c = list[2] ?? list[1];
        const values = { a: this.name(lead.i), b: this.name(second.i), c: this.name(c.i) };
        const opening = this.says.lines.opening.filter((s) => list.length > 2 || !s.includes("{c}"));
        if (free && say(fill(this.template(opening), values), 2, { still: (now) => this.rank(lead.i, now) === 0 })) {
          this.leader = lead.i;
          this.lastLead = t;
        }
      }
    } else if (lead.i !== this.leader) {
      if (this.pending?.i !== lead.i) this.pending = { i: lead.i, since: t };
      // cerca del disco un cambio de mando es un grito, no un comentario
      const late = remaining < 130;
      const settled = late ? t - this.pending.since > 0.2 && remaining > 18 : free && t - this.pending.since > 0.35 && t - this.lastLead > 1.6 && remaining > 35 && !crowded;
      if (settled) {
        const i = lead.i;
        const text = this.text("lead", { a: this.name(i), b: this.name(this.leader) });
        if (say(text, late ? 3 : 2, { still: (now) => this.rank(i, now) === 0, extra: { tag: "onLead" } })) {
          this.leader = i;
          this.lastLead = t;
        }
      }
    } else this.pending = null;

    // tramos de la carrera
    const solo = () => ({ a: this.name(lead.i) });
    const pair = () => ({ a: this.name(lead.i), b: this.name(second.i) });
    const holds = (now) => this.rank(lead.i, now) === 0;
    const bothUp = (now) => this.rank(lead.i, now) < 2 && this.rank(second.i, now) < 2;
    if (second) {
      const close = (m) => gap < m;
      event("last100", remaining <= 105 && remaining > 45, () => this.text(close(1.5) ? "close100" : "solo100", solo()), 3, { ttl: 1, still: close(1.5) ? undefined : holds });
      event("last200", remaining <= 205 && remaining > 140, () => this.text(close(3) ? "close200" : "solo200", close(3) ? pair() : solo()), 3, { ttl: 1.2, still: close(3) ? bothUp : holds });
      // antes de la recta, un silencio: que se oiga la pista
      if (remaining < 385 && remaining > 320) this.busy = Math.max(this.busy, t + 0.1);
      event("stretch", remaining <= 320 && remaining > 250, () => this.text("stretch"), 3, { ttl: 1.2 });
      event("head", remaining < 48 && gap < 1.2, () => this.text("head", pair()), 3, { ttl: 0.6, still: bothUp });
      event("half", remaining <= 500 && remaining > 420, () => this.text("half", { ...pair(), gap: lengths(gap) }), 2, { still: bothUp });
      event("early", remaining <= 800 && remaining > 720, () => this.text("early", solo()), 1, { still: holds });
    }

    // la atropellada final: alguien que viene comiéndose la ventaja
    if (second && remaining < 175 && remaining > 25 && this.once.has("first200")) {
      const before = Math.max(0, t - 1.2), then = posAt(r.horses[lead.i], before);
      for (const o of list.slice(1, 4)) {
        const gained = then - posAt(r.horses[o.i], before) - (lead.x - o.x);
        if (gained > 0.9 && lead.x - o.x < 6) {
          if (event("surge", true, () => this.text("charge", { a: this.name(o.i) }), 3, { ttl: 1, still: (now) => this.rank(o.i, now) <= 3 })) break;
        }
      }
    }
    if (remaining < 190) this.once.add("first200");

    // lo que pasa en el lote
    if (t > r.duration * 0.15) for (const [k, o] of list.entries()) this.worst[o.i] = Math.max(this.worst[o.i] ?? 0, k);
    if (free && remaining > 45 && second) {
      // duelo en la punta
      if (gap < 0.9 && remaining < 700 && remaining > 210 && t - this.lastDuel > 7 && t - this.lastLead > 0.8) {
        this.lastDuel = t;
        say(this.text("duel", pair()), 2, { still: (now) => bothUp(now) && Math.abs(posAt(r.horses[lead.i], now) - posAt(r.horses[second.i], now)) < 3 });
      }
      // escapada
      event("pullaway", gap > 6 && remaining < 650 && remaining > 230, () => this.text("pullaway", { ...solo(), gap: lengths(gap) }), 2, { still: holds });
      // el que venía atrás y ya pelea, o el que avanza de golpe
      const earlier = this.field(Math.max(0, t - 2.6));
      if (remaining < 620) {
        for (const [now, o] of list.slice(0, Math.max(2, Math.ceil(list.length / 3))).entries()) {
          const before = earlier.findIndex((e) => e.i === o.i);
          if ((this.lastCharge[o.i] ?? -99) > t - 6 || t < this.busy || now === 0 || crowded) continue;
          const still = (at) => this.rank(o.i, at) <= now + 1;
          if (now <= 1 && list.length >= 5 && (this.worst[o.i] ?? 0) >= Math.ceil(list.length * 0.6) && !this.once.has(`back${o.i}`)) {
            this.once.add(`back${o.i}`);
            this.lastCharge[o.i] = t;
            say(this.text("comeback", { a: this.name(o.i) }), 2, { still, extra: { tag: "onCharge" } });
          } else if (before - now >= 2) {
            this.lastCharge[o.i] = t;
            say(this.text("charge", { a: this.name(o.i) }), 2, { still, extra: { tag: "onCharge" } });
          }
        }
      }
      // el que mandaba y se queda
      for (const o of list.slice(Math.ceil(list.length * 0.6))) {
        const h = r.horses[o.i];
        if (list.length >= 4 && earlier.findIndex((e) => e.i === o.i) <= 1 && !this.once.has(`fade${o.i}`) && remaining < 620 && !h.collapse && !this.antics.some((a) => a.horse === o.i && Math.abs(t - a.t0) < a.dur + 3)) {
          this.once.add(`fade${o.i}`);
          say(this.text("fade", { a: h.name }), 2, { still: (now) => this.rank(o.i, now) > 1 });
        }
      }
    }

    // calma: color, los de atrás y el comentarista
    if (t > this.busy + (remaining > 320 ? 0.9 : 1.8) && remaining > 260 && t > 2 && this.leader !== null) {
      const filler = this.filler(t, list, remaining);
      if (filler) say(filler.text, 0, { who: filler.who, ttl: 1, still: filler.still, extra: filler.extra });
    }
    return out;
  }

  filler(t, list, remaining) {
    const n = list.length;
    const last = list[n - 1], holds = (i, k) => (now) => this.rank(i, now) === k;
    const options = [];
    const { mounts = [], accessories = [] } = this.looks;
    const looks = list.map((o) => o.i).filter((i) => !this.looked.has(i) && (MOUNT_CALLS[mounts[i]] || ACCESSORY_CALLS[accessories[i]]));
    if (looks.length) {
      options.push(() => {
        const i = this.choose(looks);
        this.looked.add(i);
        const text = this.template([...(MOUNT_CALLS[mounts[i]] ?? []), ...(ACCESSORY_CALLS[accessories[i]] ?? [])]);
        return { text: fill(text, { a: this.name(i) }), who: "lead" };
      });
    }
    if (n >= 4 && list[n - 2].x - last.x > 7 && !this.once.has("straggler")) {
      options.push(() => { this.once.add("straggler"); return { text: this.text("straggler", { a: this.name(last.i) }), who: "lead", still: holds(last.i, n - 1) }; });
    }
    if (n >= 4 && list[0].x - last.x < 9 && !this.once.has("pack")) {
      options.push(() => { this.once.add("pack"); return { text: this.text("pack"), who: "lead" }; });
    }
    if (n >= 3) {
      const [, b, c] = list;
      options.push(() => ({ text: this.text("second3", { a: this.name(b.i) }), who: "lead", still: holds(b.i, 1) }));
      options.push(() => ({ text: this.text("third", { a: this.name(c.i) }), who: "lead", still: holds(c.i, 2) }));
      options.push(() => ({ text: this.text("last", { a: this.name(last.i) }), who: "lead", still: holds(last.i, n - 1) }));
    }
    options.push(() => ({ text: this.text("front", { a: this.name(list[0].i) }), who: "lead", still: holds(list[0].i, 0) }));

    // la corazonada y los diálogos, sin abusar
    if (this.banters < 2 && remaining > 420 && this.rnd() < (this.banters ? 0.25 : 0.6)) {
      this.banters++;
      if (!this.once.has("pick") && this.rnd() < 0.6) {
        this.once.add("pick");
        return { text: this.favorite(), who: "side" };
      }
      const [ask, answer] = this.template(this.says.banter);
      return { text: ask, who: "side", extra: { reply: answer } };
    }
    return this.choose(options)();
  }

  /** Reacción corta del comentarista a una jugada (se decide al escribir). */
  reaction(line) {
    if (line.antic !== undefined && this.rnd() < 0.55) return this.text("onAntic", {}, true);
    if (line.tag === "onStumble") return this.text("onStumble", {}, true);
    return null;
  }

  /** El guion completo; las respuestas y reacciones van colgando de su frase. */
  full() {
    return this.script().map((line) => {
      const then = [];
      if (line.reply) then.push({ text: line.reply, who: "lead", pri: 1, excite: line.excite, ttl: 3 });
      const reaction = this.reaction(line);
      if (reaction) then.push({ text: reaction, who: "side", pri: 1, excite: 1, ttl: 3 });
      return then.length ? { ...line, then } : line;
    });
  }
}
