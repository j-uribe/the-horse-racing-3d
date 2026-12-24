import { DISTANCE, LENGTH_M, posAt } from "./race.js";
import { NARRATORS } from "./narrators.js";

const pick = (a) => a[Math.floor(Math.random() * a.length)];

function bodies(m) {
  const L = m / LENGTH_M;
  if (L < 0.3) return "apenas una cabeza";
  if (L < 0.75) return "medio cuerpo";
  if (L < 1.25) return "un cuerpo";
  const h = Math.round(L * 2) / 2;
  return `${Number.isInteger(h) ? h : Math.floor(h) + " y medio"} cuerpos`;
}

// lo que se le puede decir a cada montura y a cada accesorio
const MOUNT_CALLS = {
  unicorn: (n) => [`El unicornio de ${n} va dejando chispas de colores.`, `El unicornio de ${n} insiste en que esto es magia, no dopaje.`],
  zebra: (n) => [`La cebra de ${n} se camufla entre las franjas del pasto.`, `Rayas al viento: ahí va la cebra de ${n}.`],
  cow: (n) => [`La vaca de ${n} muge de puro entusiasmo.`, `Suena la campana: la vaca de ${n} no se rinde.`],
  pig: (n) => [`El chancho de ${n} corre como si hubiera visto barro.`, `¡Qué manera de trotar la del chancho de ${n}!`],
  llama: (n) => [`La llama de ${n} amenaza con escupir al que se acerque.`, `Elegancia andina: la llama de ${n}, con el cuello en alto.`],
  ostrich: (n) => [`El avestruz de ${n} estira el pescuezo, que aquí también cuenta.`, `Zancadas enormes del avestruz de ${n}.`],
  trex: (n) => [`El T-Rex de ${n} quiere sujetar las riendas, pero no le alcanzan los brazos.`, `Retumba la pista con el T-Rex de ${n}.`],
  dragon: (n) => [`El dragón de ${n} bate las alas; el juez recuerda que está prohibido volar.`, `Huele a humo cerca del dragón de ${n}.`],
};
const ACCESSORY_CALLS = {
  crown: (n) => `${n} corre con porte de realeza.`,
  shades: (n) => `${n} ni se despeina detrás de sus lentes.`,
  party: (n) => `${n} se puso el gorro antes de tiempo.`,
  cape: (n) => `¡La capa de ${n} flamea como de película!`,
  moustache: (n) => `El bigote de ${n} marca la diferencia… en estilo.`,
  chain: (n) => `${n} brilla con su cadena de oro.`,
  bow: (n) => `${n} luce un moño impecable.`,
};

const line = (options) => pick([options].flat());

// Relator: observa la carrera y emite frases con prioridad, con las palabras de su estilo.
export class Commentator {
  /** looks: { mounts, accessories } de cada competidor, para nombrarlos. */
  constructor(race, world = {}, looks = {}, style = "classic") {
    this.race = race;
    this.says = NARRATORS[style] ?? NARRATORS.classic;
    this.looks = looks;
    this.mentioned = new Set();
    this.world = world;
    this.leader = null;
    this.leaderSince = 0;
    this.lastLeadCall = -10;
    this.milestones = new Set();
    this.events = new Set();
    this.rankHist = [];
    this.lastHist = -1;
    this.lastCharge = {};
    this.lastAny = 0;
  }

  // un comentario sobre la montura o el accesorio de alguien aún no mencionado
  aboutLook(runners) {
    const { mounts = [], accessories = [] } = this.looks;
    const options = runners
      .filter((h) => !this.mentioned.has(h.idx))
      .map((h) => ({ h, lines: [...(MOUNT_CALLS[mounts[h.idx]]?.(h.name) ?? []), ...(ACCESSORY_CALLS[accessories[h.idx]] ? [ACCESSORY_CALLS[accessories[h.idx]](h.name)] : [])] }))
      .filter((o) => o.lines.length);
    if (!options.length) return null;
    const chosen = pick(options);
    this.mentioned.add(chosen.h.idx);
    return pick(chosen.lines);
  }

  pre() {
    const r = this.race;
    const lines = [line(this.says.pre())];
    if (this.world.welcome) lines.unshift(this.world.welcome);
    if (r.rain) lines.push(this.world.rainLine ?? "Pista pesada tras la lluvia de la tarde.");
    return lines;
  }

  winner(margin) {
    const { horses, order, photo } = this.race;
    return this.says.winner(horses[order[0]].name, margin, photo);
  }

  update(t) {
    const r = this.race;
    const out = [];
    const say = (text, pri = 1) => { out.push({ text, pri }); this.lastAny = t; };
    const alive = r.horses.filter((h) => !(h.collapse && t > h.collapse.t));
    const sorted = alive.map((h) => ({ h, x: posAt(h, t) })).sort((a, b) => b.x - a.x);
    const lead = sorted[0];
    const remaining = DISTANCE - lead.x;
    const winnerT = r.horses[r.order[0]].finishT;
    if (t >= winnerT) return out;

    // largada
    if (!this.events.has("start") && t > 0.05) {
      this.events.add("start");
      say(line(this.says.start()), 3);
    }
    if (r.events.slowHorse >= 0 && !this.events.has("slow") && t > 0.9) {
      this.events.add("slow");
      say(line(this.says.slow(r.horses[r.events.slowHorse].name)), 2);
    }
    const bolt = r.horses.find((h) => h.bolter);
    if (bolt && !this.events.has("bolt") && t > r.duration * 0.09) {
      this.events.add("bolt");
      say(line(this.says.bolt(bolt.name)), 2);
    }

    // primera mención del puntero
    if (!this.events.has("first") && t > r.duration * 0.13) {
      this.events.add("first");
      const [a, b, c] = sorted;
      say(line(this.says.opening(a.h.name, b?.h.name, c?.h.name)), 2);
      this.leader = a.h.idx; this.lastLeadCall = t;
    }

    // cambio de puntero
    if (this.events.has("first")) {
      if (lead.h.idx !== this.leader) {
        if (this.pending !== lead.h.idx) { this.pending = lead.h.idx; this.leaderSince = t; }
        if (t - this.leaderSince > 0.45 && t - this.lastLeadCall > 1.8 && remaining > 25) {
          const prev = r.horses[this.leader];
          say(line(this.says.lead(lead.h.name, prev.name)), 2);
          this.leader = lead.h.idx; this.lastLeadCall = t;
        }
      } else this.pending = null;
    }

    // hitos de distancia
    const second = sorted[1];
    const within = (m) => !!second && lead.x - second.x < m;
    const ms = [
      [800, () => this.says.early(lead.h.name)],
      [500, () => this.says.half(lead.h.name, second?.h.name, second ? bodies(lead.x - second.x) : "")],
      [320, () => this.says.stretch()],
      [200, () => this.says.last200(lead.h.name, second?.h.name, within(3))],
      [90, () => this.says.last100(within(1.2))],
    ];
    for (const [m, f] of ms) {
      if (remaining <= m && !this.milestones.has(m) && t > 1) {
        this.milestones.add(m);
        say(line(f()), m <= 200 ? 3 : 1);
        break;
      }
    }

    // historial de posiciones para detectar atropelladas
    if (t - this.lastHist >= 0.5) {
      this.lastHist = t;
      const ranks = {};
      sorted.forEach((s, i) => (ranks[s.h.idx] = i));
      this.rankHist.push({ t, ranks });
      if (this.rankHist.length > 10) this.rankHist.shift();
      const old = this.rankHist.find((e) => t - e.t >= 2.8 && t - e.t <= 3.6);
      if (old && remaining < 600 && remaining > 40) {
        for (const s of sorted.slice(0, 3)) {
          const before = old.ranks[s.h.idx];
          const now = ranks[s.h.idx];
          if (before != null && before - now >= 2 && (this.lastCharge[s.h.idx] ?? -99) < t - 6) {
            this.lastCharge[s.h.idx] = t;
            say(line(this.says.charge(s.h.name)), 2);
            break;
          }
        }
      }
    }

    // incidentes
    const st = r.events.stumbleHorse;
    if (st >= 0 && !this.events.has("stumble") && t > r.horses[st].stumbleT + 0.1) {
      this.events.add("stumble");
      say(line(this.says.stumble(r.horses[st].name)), 3);
    }
    const ch = r.events.collapseHorse;
    if (ch >= 0 && !this.events.has("collapse") && t > r.horses[ch].collapse.t + 0.35) {
      this.events.add("collapse");
      say(line(this.says.collapse(r.horses[ch].name)), 3);
    }

    // relleno: quién cierra
    if (t - this.lastAny > 3 && remaining > 260) {
      const colour = this.aboutLook(sorted.map((s) => s.h));
      if (colour) say(colour, 0);
      else if (t - this.lastAny > 4.5 && sorted.length > 3) {
        const last = sorted[sorted.length - 1];
        say(line(this.says.filler(last.h.name, sorted[1].h.name, sorted[2].h.name)), 0);
      }
    }
    return out;
  }
}
