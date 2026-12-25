// La voz del sistema (Web Speech API): respaldo mientras la neuronal no está.

// voces de juguete de macOS e iOS: últimas en la lista, pero sirven si son las
// únicas del género que se necesita
const NOVELTY = /eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|zarvox|trinoids|bells|organ|whisper|bubbles|jester|cellos|albert|bahh|boing|wobble/i;
const CARICATURE = /grandma|grandpa|rocko/i;
const GOOD = /natural|neural|premium|enhanced|mejorada|siri|google/i;
// el navegador no dice el género: se reconoce por el nombre
const FEMALE = /female|mujer|femenin|google|paulina|m[oó]nica|marisol|ang[eé]lica|francisca|isabela|soledad|helena|laura|sabina|elvira|dalia|catalina|salom[eé]|paloma|ximena|elena|camila|flo\b|sandy|shelley|grandma/i;
const MALE = /\bmale\b|hombre|masculin|jorge|juan\b|diego|carlos|pablo|ra[uú]l|[aá]lvaro|lorenzo|tom[aá]s|alonso|gonzalo|andr[eé]s|enrique|miguel|eddy|reed|rocko|grandpa/i;

export const genderOf = (name) => (FEMALE.test(name) ? "f" : MALE.test(name) ? "m" : null);

const score = (v) =>
  (GOOD.test(v.name) ? 8 : 0) + (/es[-_](CL|419|MX|US|AR|CO|PE)/i.test(v.lang) ? 4 : 0) + (/es[-_]CL/i.test(v.lang) ? 1 : 0) - (NOVELTY.test(v.name) ? 20 : 0) - (CARICATURE.test(v.name) ? 2 : 0);

/**
 * La voz del género pedido; si no hay ninguna, una de género desconocido y recién
 * entonces la del otro. shift corrige el tono cuando no es del género pedido.
 */
export function pickVoice(voices, gender, second = false) {
  const ranked = [...voices].sort((a, b) => score(b) - score(a));
  const same = ranked.filter((v) => genderOf(v.name) === gender);
  const unknown = ranked.filter((v) => genderOf(v.name) === null);
  const pool = same.length ? same : unknown.length ? unknown : ranked;
  // sin lista no se sabe cuál sonará: el tono queda como está
  const shift = same.length || !pool.length ? 1 : gender === "m" ? 0.7 : 1.25;
  return { voice: (second && pool[1]) || pool[0], shift };
}

export function createSystemVoice() {
  const ok = "speechSynthesis" in globalThis;
  let voices = [];
  function choose() {
    voices = speechSynthesis.getVoices().filter((v) => /^es/i.test(v.lang));
  }
  if (ok) {
    speechSynthesis.addEventListener?.("voiceschanged", choose);
    choose();
  }
  let current = null;
  return {
    ok,
    /** done() se llama una sola vez, al terminar o si algo falla. */
    say(text, { rate = 1.1, pitch = 1, gender, second = false }, done) {
      if (!ok) return done();
      const u = new SpeechSynthesisUtterance(text);
      if (!voices.length) choose(); // en algunos navegadores la lista llega tarde
      const { voice, shift } = pickVoice(voices, gender, second);
      u.lang = voice?.lang || "es-CL";
      if (voice) u.voice = voice;
      u.rate = rate;
      u.pitch = Math.min(2, pitch * shift);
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
      speechSynthesis.resume(); // Chrome a veces queda en pausa y no dice nada
      speechSynthesis.speak(u);
    },
    stop() {
      current = null;
      if (ok) speechSynthesis.cancel();
    },
  };
}
