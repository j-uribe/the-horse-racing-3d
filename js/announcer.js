// El director de cabina: decide qué frase sale, cuándo y con qué voz. Lo que se
// lee en pantalla es siempre lo que se está diciendo.
import { spoken, toSpeech } from "./voice/text.js";

const GAP = 0.18; // respiro entre frases, en segundos

const now = () => performance.now() / 1000;
// cuánto dura en pantalla una frase sin voz
const reading = (text) => Math.max(1.1, Math.min(4.5, text.length / 17));

/**
 * sound: el mezclador (duck). system: la voz.
 * show(line): escribe la frase. cast(): el reparto del relator elegido.
 */
export function createAnnouncer({ sound, system, show, cast }) {
  let current = null, waiting = null, enabled = false, timer = 0;

  const persona = (line) => cast()[line.who ?? "lead"];

  // cómo se dice: la intensidad apura y sube apenas el tono
  function delivery(line) {
    const who = persona(line), excite = line.excite ?? 0;
    return {
      text: toSpeech(line.text),
      voice: {
        rate: who.system.rate * (1 + 0.04 * excite), pitch: who.system.pitch * (1 + 0.02 * excite), gender: who.gender,
        // si los dos de la cabina son del mismo género, el segundo usa otra voz
        second: line.who === "side" && cast().lead.gender === who.gender,
      },
    };
  }

  const fresh = (line) => (line.until === undefined || now() <= line.until) && (line.still?.() ?? true);

  function stamp(line) {
    if (line.ttl !== undefined) line.until = now() + line.ttl;
    return line;
  }

  function finish(turn) {
    if (current !== turn) return;
    current = null;
    clearTimeout(timer);
    sound.duck(false);
    // lo encadenado (una respuesta, los puestos) sigue, salvo que espere algo mayor
    const [reply, ...rest] = turn.line.then ?? [];
    if (reply && (!waiting || waiting.pri <= reply.pri)) waiting = stamp({ ...reply, then: rest });
    timer = setTimeout(() => {
      const next = waiting;
      waiting = null;
      if (next && !current && fresh(next)) start(next);
    }, GAP * 1000);
  }

  function cut() {
    const turn = current;
    if (!turn) return;
    current = null;
    clearTimeout(timer);
    turn.stop?.();
  }

  function mute(turn, seconds) {
    turn.ends = now() + seconds;
    timer = setTimeout(() => finish(turn), seconds * 1000);
  }

  function start(line) {
    clearTimeout(timer);
    const turn = (current = { line, pri: line.pri, ends: now() + reading(line.text) });
    try {
      perform(turn);
    } catch (error) {
      console.warn("Falló la voz; la frase queda escrita.", error);
      silence(turn);
    }
  }

  // sin voz: la frase queda en pantalla lo que toma leerla
  function silence(turn) {
    if (current !== turn) return;
    clearTimeout(timer);
    turn.stop = null;
    show(turn.line, spoken(turn.line.text));
    mute(turn, reading(turn.line.text));
  }

  function perform(turn) {
    const { line } = turn;
    show(line, spoken(line.text));
    if (line.mute || (!enabled && !line.force) || !system.ok) return mute(turn, reading(line.text));
    const how = delivery(line);
    turn.stop = () => system.stop();
    turn.ends = now() + how.text.length / 14;
    sound.duck(true);
    system.say(how.text, how.voice, () => finish(turn));
  }

  return {
    get enabled() { return enabled; },
    set enabled(on) {
      enabled = on;
      if (!on) this.stop();
    },

    /**
     * line: { text, pri (0 relleno … 4 llegada), who: "lead" | "side",
     * excite 0..3, ttl (segundos de vigencia), still(), then: [líneas que la
     * siguen], now (corta lo que haya), force (suena aunque la voz esté apagada) }
     */
    say(line) {
      stamp(line);
      // una frase que nunca avisó su final (audio suspendido) no tapa a las demás
      if (current && now() > current.ends + 4) cut();
      if (line.now) cut();
      if (!current) { waiting = null; return start(line); }
      // solo algo mayor corta lo que se está diciendo
      // a una jugada que está por terminar se la deja cerrar la idea
      const almost = current.pri >= 2 && line.pri < 4 && current.ends - now() < 1.3;
      const interrupts = line.pri >= 3 && line.pri > current.pri && !almost;
      // una locura sí corta el relleno y los comentarios de color
      if (interrupts || (line.pri >= 2.5 && current.pri <= 1)) {
        waiting = null;
        cut();
        return start(line);
      }
      if (line.pri === 0) return; // el relleno nunca hace fila
      if (!waiting || line.pri >= waiting.pri) waiting = line;
    },

    stop() {
      waiting = null;
      cut();
      clearTimeout(timer);
      system.stop();
      sound.duck(false);
    },

    /** Para la cabina: quién habla, cuánto abre la boca y con qué ánimo. */
    speaking() {
      if (!current) return null;
      // la boca se mueve al ritmo de las sílabas
      const t = now();
      const mouth = current.ends > t ? Math.max(0, Math.sin(t * 19) * 0.45 + Math.sin(t * 7.3) * 0.35 + 0.25) : 0;
      return { line: current.line, mouth };
    },
  };
}
