// Lo escrito se convierte en lo que se pronuncia: mismas palabras, sin símbolos.

// los emojis son para la pantalla: leídos en voz alta suenan a "micrófono de estudio"
export const spoken = (text) => text.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").replace(/\s+/g, " ").trim();

const UNITS = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"];
const TENS = [, , , "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
const HUNDREDS = [, "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];
const ORDINALS = [, "primero", "segundo", "tercero", "cuarto", "quinto", "sexto", "séptimo", "octavo", "noveno", "décimo", "undécimo", "duodécimo"];

export function inWords(n) {
  if (n < 30) return UNITS[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ` y ${UNITS[n % 10]}` : "");
  if (n === 100) return "cien";
  if (n < 1000) return HUNDREDS[Math.floor(n / 100)] + (n % 100 ? ` ${inWords(n % 100)}` : "");
  return n === 1000 ? "mil" : String(n);
}

// un nombre TODO EN MAYÚSCULAS se deletrearía
const calm = (word) => word[0] + word.slice(1).toLowerCase();

export function toSpeech(text) {
  return spoken(text)
    .replace(/T-Rex/gi, "tiranosaurio")
    .replace(/(\d+) (?:½|y medio) cuerpos/g, (_, n) => (n === "1" ? "un cuerpo y medio" : `${inWords(+n)} cuerpos y medio`))
    .replace(/(\d+)\s?°/g, (_, n) => ORDINALS[+n] ?? inWords(+n))
    .replace(/\b\d{1,4}\b/g, (n) => inWords(+n))
    .replace(/\p{Lu}{4,}/gu, calm)
    .replace(/[«»"“”]/g, "")
    .replace(/…/g, "...")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();
}
