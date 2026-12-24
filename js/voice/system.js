// La voz del sistema (Web Speech API): respaldo mientras la neuronal no está.

// voces de juguete de macOS e iOS
const NOVELTY = /eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|zarvox|trinoids|bells|organ|whisper|bubbles|jester|cellos|albert|bahh|boing|wobble/i;
const GOOD = /natural|neural|premium|enhanced|mejorada|siri|google/i;

const score = (v) =>
  (GOOD.test(v.name) ? 8 : 0) + (/es[-_](CL|419|MX|US|AR|CO|PE)/i.test(v.lang) ? 4 : 0) + (/es[-_]CL/i.test(v.lang) ? 1 : 0) - (NOVELTY.test(v.name) ? 20 : 0);

export function createSystemVoice() {
  const ok = "speechSynthesis" in globalThis;
  let voices = [];
  if (ok) {
    const choose = () => (voices = speechSynthesis.getVoices().filter((v) => /^es/i.test(v.lang)).sort((a, b) => score(b) - score(a)));
    choose();
    speechSynthesis.addEventListener?.("voiceschanged", choose);
  }
  let current = null;
  return {
    ok,
    get name() { return voices[0]?.name ?? ""; },
    /** done() se llama una sola vez, al terminar o si algo falla. */
    say(text, { rate = 1.1, pitch = 1, second = false }, done) {
      if (!ok) return done();
      const u = new SpeechSynthesisUtterance(text);
      // el comentarista de apoyo usa otra voz, si hay
      const voice = second && voices[1] && score(voices[1]) > -10 ? voices[1] : voices[0];
      u.lang = voice?.lang || "es-CL";
      if (voice) u.voice = voice;
      u.rate = rate;
      u.pitch = pitch;
      // algunos navegadores se quedan mudos sin avisar
      const guard = setTimeout(() => finish(), 2500 + text.length * 110);
      const finish = () => {
        clearTimeout(guard);
        if (current !== u) return;
        current = null;
        done();
      };
      u.onend = u.onerror = finish;
      current = u;
      speechSynthesis.speak(u);
    },
    stop() {
      current = null;
      if (ok) speechSynthesis.cancel();
    },
  };
}
