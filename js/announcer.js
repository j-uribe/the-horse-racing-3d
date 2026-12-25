// El director de cabina: decide qué frase sale, cuándo y con qué voz. Lo que se
// lee en pantalla es siempre lo que se está diciendo.
import { spoken, toSpeech } from "./voice/text.js";

const GAP = 0.18; // respiro entre frases, en segundos
const PATIENCE = 0.7; // cuánto se espera un audio que aún se sintetiza

const now = () => performance.now() / 1000;
// cuánto dura en pantalla una frase sin voz
const reading = (text) => Math.max(1.1, Math.min(4.5, text.length / 17));

/**
 * sound: el mezclador (voiceBus y duck). neural y system: las voces.
 * show(line): escribe la frase. cast(): el reparto del relator elegido.
 */
export function createAnnouncer({ sound, neural, system, show, cast }) {
  let current = null, waiting = null, enabled = false, timer = 0, meter = null;

  const persona = (line) => cast()[line.who ?? "lead"];

  // cómo se sintetiza: la intensidad apura y sube apenas el tono; más que eso deforma la voz
  function delivery(line) {
    const who = persona(line), excite = line.excite ?? 0;
    const pitch = 1 + 0.01 * excite;
    const pace = who.speed * (1 + 0.035 * excite);
    return {
      request: { text: toSpeech(line.text), voice: who.voice, speed: Math.round((pace / pitch) * 100) / 100 },
      pitch,
      gain: who.gain * (1 + 0.11 * excite),
      system: {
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

  function play(turn, audio, { pitch, gain }) {
    const ctx = sound.ctx;
    const buffer = ctx.createBuffer(1, audio.pcm.length, audio.rate);
    buffer.copyToChannel(audio.pcm, 0);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = pitch;
    const level = ctx.createGain();
    level.gain.value = gain;
    source.connect(level).connect(sound.voiceBus);
    source.onended = () => finish(turn);
    turn.stop = () => {
      source.onended = null;
      level.gain.setTargetAtTime(0, ctx.currentTime, 0.025);
      source.stop(ctx.currentTime + 0.1);
    };
    turn.ends = now() + buffer.duration / pitch;
    turn.voice = "neural";
    sound.duck(true);
    source.start();
  }

  function start(line) {
    clearTimeout(timer);
    const turn = (current = { line, pri: line.pri, ends: now() + reading(line.text), voice: "none" });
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
    turn.voice = "none";
    turn.stop = null;
    show(turn.line, spoken(turn.line.text));
    mute(turn, reading(turn.line.text));
  }

  function speakSystem(turn, how) {
    if (!system.ok) return mute(turn, reading(turn.line.text));
    turn.voice = "system";
    turn.stop = () => system.stop();
    turn.ends = now() + how.request.text.length / 14;
    sound.duck(true);
    system.say(how.request.text, how.system, () => finish(turn));
  }

  function perform(turn) {
    const { line } = turn;
    const announce = () => show(line, spoken(line.text));
    if (line.mute || (!enabled && !line.force)) { announce(); return mute(turn, reading(line.text)); }
    const how = delivery(line);
    if (neural.ready && sound.ctx?.state === "running") {
      const audio = neural.peek(how.request);
      if (audio) { announce(); return play(turn, audio, how); }
      let late = false;
      timer = setTimeout(() => {
        late = true;
        if (current !== turn) return;
        // no alcanzó: la frase entera la dice la voz del sistema, mejor que callarse
        announce();
        speakSystem(turn, how);
      }, PATIENCE * 1000);
      neural.request(how.request, true).then((done) => {
        if (current !== turn || late) return;
        clearTimeout(timer);
        announce();
        if (done) play(turn, done, how);
        else speakSystem(turn, how);
      }).catch(() => silence(turn));
      return;
    }
    announce();
    speakSystem(turn, how);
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

    /** Deja sintetizadas de antemano las frases que vienen, en orden. */
    prepare(lines) {
      const all = lines.flatMap((line) => [line, ...(line.then ?? [])]).filter((line) => line.text);
      if (enabled && neural.ready) neural.prepare(all.map((line) => delivery(line).request));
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
      let mouth;
      if (current.voice === "neural") {
        meter ??= new Float32Array(sound.analyser.fftSize);
        sound.analyser.getFloatTimeDomainData(meter);
        let sum = 0;
        for (const v of meter) sum += v * v;
        mouth = Math.min(1, Math.sqrt(sum / meter.length) * 7);
      } else {
        // sin audio que medir, la boca se mueve al ritmo de las sílabas
        const t = now();
        mouth = current.ends > t ? Math.max(0, Math.sin(t * 19) * 0.45 + Math.sin(t * 7.3) * 0.35 + 0.25) : 0;
      }
      return { line: current.line, mouth };
    },
  };
}
