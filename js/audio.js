// Sonido sintetizado con Web Audio (sin archivos externos).
export class Sound {
  constructor() { this.ctx = null; this.muted = false; }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(ctx.destination);

    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) { b = 0.97 * b + 0.03 * (Math.random() * 2 - 1); d[i] = b * 6; }
    this.noise = buf;

    // público
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 650; bp.Q.value = 0.5;
    this.crowdGain = ctx.createGain(); this.crowdGain.gain.value = 0;
    src.connect(bp).connect(this.crowdGain).connect(this.master);
    src.start();
  }

  // pista de audio para grabar la llegada en video
  stream() {
    if (!this.ctx || !this.ctx.createMediaStreamDestination) return null;
    if (!this.dest) { this.dest = this.ctx.createMediaStreamDestination(); this.master.connect(this.dest); }
    return this.dest.stream;
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05);
  }

  crowd(level) {
    if (!this.ctx) return;
    this.crowdGain.gain.setTargetAtTime(0.02 + level * 0.35, this.ctx.currentTime, 0.4);
  }

  bell() {
    if (!this.ctx) return;
    const ctx = this.ctx, t0 = ctx.currentTime;
    for (let k = 0; k < 9; k++) {
      const t = t0 + k * 0.11;
      for (const [f, a] of [[1480, 0.12], [2960, 0.05], [4100, 0.03]]) {
        const o = ctx.createOscillator(); o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.3);
      }
    }
  }

  hoof(vol = 0.5) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = this.noise;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 260 + Math.random() * 120;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol * 0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    s.connect(lp).connect(g).connect(this.master);
    s.start(t, Math.random() * 1.5, 0.1);
  }

  // ráfaga de ruido filtrado: base de explosiones y del rugido del público
  burst({ at = 0, type = "lowpass", from, to, gain, attack = 0.005, decay }) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime + at;
    const s = ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + decay);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random()); s.stop(t + decay + 0.05);
  }

  firework() {
    this.burst({ from: 900, to: 90, gain: 0.5, decay: 0.7 });
    this.burst({ at: 0.18, type: "highpass", from: 3500, to: 6000, gain: 0.07, decay: 0.6 });
  }

  // ovación al cruzar el disco
  cheer() {
    this.burst({ type: "bandpass", from: 700, to: 1100, gain: 0.55, attack: 0.5, decay: 3.2 });
  }

  // tono con glissando y vibrato: base de las voces de las monturas
  cry({ at = 0, wave = "sawtooth", notes, dur, gain = 0.16, vibrato = 0, depth = 0, cutoff = 2600 }) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime + at;
    const o = ctx.createOscillator(); o.type = wave;
    notes.forEach((f, i) => {
      const when = t + (dur * i) / Math.max(1, notes.length - 1);
      if (i === 0) o.frequency.setValueAtTime(f, when);
      else o.frequency.exponentialRampToValueAtTime(f, when);
    });
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.04);
    g.gain.setValueAtTime(gain, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g).connect(this.master);
    if (vibrato) {
      const lfo = ctx.createOscillator(); lfo.frequency.value = vibrato;
      const amp = ctx.createGain(); amp.gain.value = depth;
      lfo.connect(amp).connect(o.frequency);
      lfo.start(t); lfo.stop(t + dur);
    }
    o.start(t); o.stop(t + dur + 0.02);
  }

  /** La "voz" de cada montura. */
  animal(mount) {
    const calls = {
      horse: () => this.cry({ notes: [620, 1150, 820, 460, 300], dur: 0.9, vibrato: 14, depth: 90, gain: 0.1 }),
      unicorn: () => [1047, 1319, 1568, 2093, 2637].forEach((f, i) => this.cry({ at: i * 0.08, wave: "sine", notes: [f, f], dur: 0.4, gain: 0.08, cutoff: 8000 })),
      zebra: () => [0, 0.22, 0.44].forEach((at) => this.cry({ at, notes: [480, 820, 300], dur: 0.16, gain: 0.11 })),
      cow: () => this.cry({ notes: [150, 175, 165, 120], dur: 1.1, vibrato: 5, depth: 4, cutoff: 900, gain: 0.3 }),
      pig: () => [0, 0.24].forEach((at) => this.cry({ at, wave: "square", notes: [210, 140, 260], dur: 0.18, vibrato: 40, depth: 60, cutoff: 1400, gain: 0.14 })),
      llama: () => this.cry({ wave: "triangle", notes: [330, 440, 390], dur: 0.6, vibrato: 9, depth: 25, gain: 0.2 }),
      ostrich: () => [0, 0.26].forEach((at) => this.cry({ at, wave: "sine", notes: [110, 75], dur: 0.22, gain: 0.45 })),
      trex: () => { this.cry({ notes: [190, 95, 60], dur: 1.2, vibrato: 30, depth: 25, cutoff: 700, gain: 0.35 }); this.burst({ from: 800, to: 120, gain: 0.4, attack: 0.1, decay: 1.2 }); },
      dragon: () => { this.cry({ notes: [320, 520, 110], dur: 1.1, vibrato: 22, depth: 45, cutoff: 1600, gain: 0.2 }); this.burst({ type: "bandpass", from: 500, to: 2500, gain: 0.3, attack: 0.3, decay: 1.3 }); },
    };
    calls[mount]?.();
  }

  // clarín: llamada a la pista
  bugle() {
    const notes = [[392, 0, 0.14], [523, 0.15, 0.14], [659, 0.3, 0.14], [784, 0.45, 0.34], [659, 0.82, 0.14], [784, 0.97, 0.6]];
    for (const [f, at, dur] of notes) this.cry({ at, notes: [f, f], dur, gain: 0.1, cutoff: 2200, vibrato: 6, depth: 4 });
  }

  // aviso cómico: un resorte
  boing() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = "triangle";
    o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(720, t + 0.16); o.frequency.exponentialRampToValueAtTime(260, t + 0.42);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 22;
    const depth = ctx.createGain(); depth.gain.value = 40;
    lfo.connect(depth).connect(o.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g).connect(this.master);
    o.start(t); lfo.start(t); o.stop(t + 0.52); lfo.stop(t + 0.52);
  }

  shutter() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    for (const dt of [0, 0.07]) {
      const s = ctx.createBufferSource(); s.buffer = this.noise;
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.5, t + dt); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.04);
      s.connect(hp).connect(g).connect(this.master);
      s.start(t + dt, Math.random(), 0.05);
    }
  }

  fanfare() {
    if (!this.ctx) return;
    const ctx = this.ctx, t0 = ctx.currentTime + 0.05;
    const notes = [[523, 0], [659, 0.14], [784, 0.28], [1047, 0.42]];
    for (const [f, dt] of notes) {
      const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2200;
      const g = ctx.createGain();
      const t = t0 + dt, dur = dt === 0.42 ? 0.7 : 0.16;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(lp).connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
    }
  }
}

// Relato por voz (Web Speech API), opcional.
const STALE_MS = 6000;
// los emojis son para la pantalla: leídos en voz alta suenan a "micrófono de estudio"
export const spoken = (text) => text.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").replace(/\s+/g, " ").trim();
export class Voice {
  constructor() {
    this.enabled = false;
    this.voice = null;
    this.ok = "speechSynthesis" in window;
    if (this.ok) {
      const choose = () => {
        const vs = speechSynthesis.getVoices();
        this.voice = vs.find((v) => /es[-_]CL/i.test(v.lang)) || vs.find((v) => /es[-_](419|MX|US|AR)/i.test(v.lang)) || vs.find((v) => /^es/i.test(v.lang)) || null;
      };
      choose();
      speechSynthesis.onvoiceschanged = choose;
    }
  }
  /**
   * Una frase a la vez, entera. Mientras se habla queda en espera una sola (la
   * más importante y reciente); solo un grito mayor (largada, caída, ganador) corta.
   */
  say(text, pri) {
    if (!this.ok || !this.enabled) return;
    const line = { text: spoken(text), pri, at: performance.now() };
    if (!this.current) return this.speak(line);
    if (pri >= 3 && pri > this.current.pri) {
      this.pending = null;
      speechSynthesis.cancel();
      return this.speak(line);
    }
    if (!this.pending || pri >= this.pending.pri) this.pending = line;
  }
  speak(line) {
    const u = new SpeechSynthesisUtterance(line.text);
    u.lang = this.voice?.lang || "es-CL";
    if (this.voice) u.voice = this.voice;
    Object.assign(u, this.style ?? { rate: 1.15, pitch: 1 });
    const done = () => {
      if (this.current?.utterance !== u) return; // ya la reemplazó otra
      const next = this.pending;
      this.current = this.pending = null;
      // lo que esperó demasiado ya no viene al caso
      if (next && performance.now() - next.at < STALE_MS) this.speak(next);
    };
    u.onend = u.onerror = done;
    this.current = { ...line, utterance: u };
    speechSynthesis.speak(u);
  }
  stop() {
    this.current = this.pending = null;
    if (this.ok) speechSynthesis.cancel();
  }
}
