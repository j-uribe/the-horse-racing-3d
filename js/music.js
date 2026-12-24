// Música de cada mundo, sintetizada en el momento con Web Audio.
// Melodías de dominio público (Obertura de "Guillermo Tell", Rossini, 1829;
// "Jingle Bells", Pierpont, 1857) y originales escritas para el juego.
const NOTE = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
const hz = (name) => {
  const m = /^([A-G]#?)(\d)$/.exec(name);
  return m ? 440 * 2 ** ((NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12) : 0;
};

// "nota:duración" en tiempos; "-" es silencio
const tune = (text) => text.trim().split(/\s+/).map((tok) => {
  const [n, d] = tok.split(":");
  return { f: hz(n), d: +d };
});

const TELL = tune(`
  B4:.25 B4:.25 B4:.5 B4:.25 B4:.25 B4:.5 B4:.25 B4:.25 E5:.5 F#5:.5 G#5:.5
  B4:.25 B4:.25 B4:.5 B4:.25 B4:.25 E5:.5 G#5:.25 G#5:.25 F#5:.5 D#5:.5 B4:.5
  B4:.25 B4:.25 B4:.5 B4:.25 B4:.25 B4:.5 B4:.25 B4:.25 E5:.5 F#5:.5 G#5:.5
  E5:.25 G#5:.25 B5:1 A5:.25 G#5:.25 F#5:.25 E5:.25 G#5:.5 E5:.5
`);
const JINGLE = tune(`
  E5:.5 E5:.5 E5:1 E5:.5 E5:.5 E5:1 E5:.5 G5:.5 C5:.75 D5:.25 E5:2
  F5:.5 F5:.5 F5:.75 F5:.25 F5:.5 E5:.5 E5:.5 E5:.25 E5:.25 E5:.5 D5:.5 D5:.5 E5:.5 D5:1 G5:1
`);

export const SONGS = {
  classic: { bpm: 144, lead: TELL, wave: "sawtooth", cutoff: 2400, bass: ["E2", "B2", "E2", "B2", "A2", "E2", "B2", "B2"], beat: "gallop" },
  xmas: { bpm: 132, lead: JINGLE, wave: "bell", bass: ["C3", "G2", "C3", "G2", "F2", "C3", "D3", "G2"], beat: "sleigh" },
  desert: {
    bpm: 128, wave: "square", cutoff: 1500, beat: "gallop",
    lead: tune(`A4:.75 A4:.25 C5:.5 A4:.5 E5:1.5 -:.5 D5:.5 C5:.5 D5:.5 E5:.5 A4:2
      A4:.75 A4:.25 C5:.5 D5:.5 E5:1 G5:1 F5:.5 E5:.5 D5:.5 C5:.5 E5:2`),
    bass: ["A2", "E2", "A2", "E2", "D2", "A2", "E2", "E2"],
  },
  moon: {
    bpm: 96, wave: "sine", beat: "none",
    lead: tune(`C5:.5 G5:.5 E5:.5 B5:.5 G5:1 -:1 A4:.5 E5:.5 C5:.5 G5:.5 E5:1 -:1
      F4:.5 C5:.5 A4:.5 E5:.5 C5:1 -:1 G4:.5 D5:.5 B4:.5 F5:.5 D5:2`),
    bass: ["C2", "C2", "A1", "A1", "F2", "F2", "G2", "G2"],
  },
  neon: {
    bpm: 118, wave: "sawtooth", cutoff: 1800, beat: "drive",
    lead: tune(`E5:.75 D5:.75 B4:.5 G4:1 A4:.5 B4:.5 E5:.75 D5:.75 B4:.5 D5:2
      C5:.75 B4:.75 G4:.5 E4:1 G4:.5 A4:.5 B4:1.5 -:.5 D5:.5 E5:1.5`),
    bass: ["E2", "E3", "E2", "E3", "C2", "C3", "D2", "D3"],
  },
  candy: {
    bpm: 150, wave: "marimba", beat: "soft",
    lead: tune(`C5:.5 E5:.5 G5:.5 C6:.5 G5:.5 E5:.5 D5:.5 G5:.5 F5:.5 A5:.5 G5:1 E5:.5 C5:.5 D5:1
      E5:.5 E5:.5 G5:.5 E5:.5 F5:.5 D5:.5 B4:.5 D5:.5 C5:.5 E5:.5 G5:.5 E5:.5 C6:2`),
    bass: ["C3", "G2", "F2", "G2", "C3", "F2", "G2", "C3"],
  },
  volcano: {
    bpm: 140, wave: "square", cutoff: 1500, beat: "drive",
    lead: tune(`D5:.5 D5:.25 D5:.25 F5:.5 D5:.5 C5:.5 A4:.5 D5:1 D5:.5 F5:.5 G5:.5 A5:.5 G5:.5 F5:.5 E5:1
      A5:.75 G5:.25 F5:.5 E5:.5 D5:.5 E5:.5 F5:1 A#4:.5 C5:.5 D5:.5 E5:.5 D5:2`),
    bass: ["D2", "D2", "C2", "C2", "A#1", "A#1", "A1", "A1"],
  },
  ocean: {
    bpm: 112, wave: "marimba", beat: "soft",
    lead: tune(`G4:.5 C5:.5 E5:.5 D5:.5 C5:1 G4:1 A4:.5 C5:.5 F5:.5 E5:.5 D5:2
      E5:.5 G5:.5 E5:.5 C5:.5 D5:1 B4:1 A4:.5 B4:.5 C5:.5 D5:.5 C5:2`),
    bass: ["C3", "G2", "F2", "C3", "A2", "E2", "F2", "G2"],
  },
};

export class Music {
  constructor(sound) {
    this.sound = sound;
    this.enabled = true;
    this.timer = null;
  }

  get ctx() { return this.sound.ctx; }

  play(key) {
    this.stop();
    if (!this.enabled || !this.ctx) return;
    this.song = SONGS[key] ?? SONGS.classic;
    this.out = this.ctx.createGain();
    this.out.gain.value = 0.55;
    this.out.connect(this.sound.master);
    const start = this.ctx.currentTime + 0.1;
    this.lead = { i: 0, at: start };
    this.pulse = { i: 0, at: start };
    this.timer = setInterval(() => this.schedule(), 80);
    this.schedule();
  }

  stop(fade = 0.4) {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
    const out = this.out;
    out.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 3);
    setTimeout(() => out.disconnect(), fade * 1500);
  }

  schedule() {
    const { song, ctx } = this, spb = 60 / song.bpm, until = ctx.currentTime + 0.35;
    // si la pestaña estuvo en segundo plano, se retoma desde ahora
    for (const cursor of [this.lead, this.pulse]) if (cursor.at < ctx.currentTime - 0.2) cursor.at = ctx.currentTime;
    while (this.lead.at < until) {
      const n = song.lead[this.lead.i++ % song.lead.length];
      const dur = n.d * spb;
      if (n.f) this.voice(n.f, this.lead.at, dur, song.wave, 0.075, song.cutoff);
      this.lead.at += dur;
    }
    while (this.pulse.at < until) {
      const i = this.pulse.i++, at = this.pulse.at;
      const note = song.bass[Math.floor(i / 2) % song.bass.length];
      if (i % 2 === 0 || song.beat === "drive") this.voice(hz(note), at, spb * 0.45, "triangle", 0.16);
      this.drum(song.beat, i, at, spb);
      this.pulse.at += spb / 2;
    }
  }

  drum(beat, i, at, spb) {
    const hit = (t, type, freq, gain, dur) => this.noiseHit(t, type, freq, gain, dur);
    if (beat === "gallop") { hit(at, "lowpass", 180, 0.3, 0.08); if (i % 2) { hit(at + spb * 0.16, "lowpass", 240, 0.16, 0.06); hit(at + spb * 0.32, "lowpass", 240, 0.16, 0.06); } }
    else if (beat === "drive") { if (i % 2 === 0) hit(at, "lowpass", 130, 0.45, 0.14); else hit(at, "highpass", 6000, 0.06, 0.05); if (i % 4 === 2) hit(at, "bandpass", 1600, 0.16, 0.12); }
    else if (beat === "sleigh") { hit(at, "highpass", 7000, i % 2 ? 0.05 : 0.1, 0.07); }
    else if (beat === "soft" && i % 2) hit(at, "highpass", 5000, 0.035, 0.05);
  }

  noiseHit(at, type, freq, gain, dur) {
    const ctx = this.ctx;
    const s = ctx.createBufferSource(); s.buffer = this.sound.noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f).connect(g).connect(this.out);
    s.start(at, Math.random() * 1.5, dur + 0.02);
  }

  voice(freq, at, dur, wave, gain, cutoff) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    let dest = g;
    if (cutoff) { const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = cutoff; lp.connect(g); dest = lp; }
    // campana y marimba: senoidales con un armónico, ataque seco y cola
    const partials = wave === "bell" ? [["sine", 1, 1], ["sine", 2.76, 0.35]] : wave === "marimba" ? [["sine", 1, 1], ["sine", 4, 0.2]] : [[wave, 1, 1]];
    const tail = wave === "bell" ? dur + 0.35 : wave === "sine" ? dur + 0.5 : dur;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gain, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + tail);
    for (const [type, mult, level] of partials) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq * mult;
      const l = ctx.createGain(); l.gain.value = level;
      o.connect(l).connect(dest);
      o.start(at); o.stop(at + tail + 0.02);
    }
    g.connect(this.out);
  }
}
