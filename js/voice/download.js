// Descarga por trozos a la caché del navegador: si se corta, la próxima vez
// sigue donde quedó.
import { CACHE, PART, partCount, partKey } from "./model.js";

/** Cuántos bytes faltan por bajar: 0 si todos los trozos están guardados. */
export async function missingBytes(files) {
  const all = Object.values(files);
  const cache = "caches" in globalThis ? await caches.open(CACHE).catch(() => null) : null;
  const keys = new Set((await cache?.keys())?.map((r) => r.url));
  const size = (file, i) => Math.min(PART, file.bytes - i * PART);
  return all.reduce((sum, f) => sum + Array.from({ length: partCount(f) }, (_, i) => (keys.has(partKey(f, i)) ? 0 : size(f, i))).reduce((a, b) => a + b, 0), 0);
}

async function fetchPart(file, i, signal) {
  const from = i * PART, to = Math.min(file.bytes, from + PART) - 1;
  const whole = from === 0 && to === file.bytes - 1;
  const res = await fetch(file.url, { signal, headers: whole ? {} : { Range: `bytes=${from}-${to}` } });
  if (!res.ok || (!whole && res.status !== 206)) throw new Error(`descarga ${res.status}`);
  const data = await res.arrayBuffer();
  if (data.byteLength !== to - from + 1) throw new Error("descarga incompleta");
  return data;
}

/** Entrega cada archivo completo como ArrayBuffer; onBytes(n) avisa el avance. */
export async function download(files, onBytes, signal) {
  const cache = "caches" in globalThis ? await caches.open(CACHE).catch(() => null) : null;
  const out = {};
  for (const [name, file] of Object.entries(files)) {
    const data = new Uint8Array(file.bytes);
    for (let i = 0; i < partCount(file); i++) {
      const key = partKey(file, i);
      let buffer = await cache?.match(key).then((r) => r?.arrayBuffer()).catch(() => null);
      if (!buffer) {
        buffer = await fetchPart(file, i, signal);
        // sin espacio en disco la voz funciona igual, solo que no queda guardada
        await cache?.put(key, new Response(buffer.slice(0))).catch(() => {});
      }
      data.set(new Uint8Array(buffer), i * PART);
      onBytes?.(buffer.byteLength);
    }
    out[name] = data.buffer;
  }
  return out;
}
