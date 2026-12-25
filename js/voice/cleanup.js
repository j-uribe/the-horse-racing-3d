// La voz neuronal se quitó: esto libera lo que dejó guardado en el navegador
// (unos 289 MB). Solo sus dos nombres exactos, porque el origen puede tener
// cachés y datos de otras páginas.
export const OLD_CACHE = "thr-voice-supertonic2-v1";
export const OLD_KEYS = ["thr-voice-loading"];

export async function forgetNeuralVoice(store = () => localStorage, cacheStore = () => globalThis.caches) {
  try { OLD_KEYS.forEach((key) => store().removeItem(key)); } catch {}
  try { await cacheStore()?.delete(OLD_CACHE); } catch {}
}
