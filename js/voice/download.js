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

const RETRY_WAITS = [1000, 3000, 8000]; // solo para cortes breves

/** Error con la causa (kind) para explicarla; brief: vale la pena reintentar solo. */
const failure = (kind, message, brief = false) => Object.assign(new Error(message), { kind, brief });
const named = (error) => (error?.name && error.name !== "Error" ? `${error.name}: ${error.message}` : String(error?.message ?? error));
const dropped = (error) => failure("network", named(error), true);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const hex = (buffer) => Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, "0")).join("");
const fileName = (file) => file.url.split("/").pop();
const partSize = (file, i) => Math.min(PART, file.bytes - i * PART);

async function requestPart(file, i, signal) {
  const from = i * PART, to = from + partSize(file, i) - 1;
  const whole = from === 0 && to === file.bytes - 1;
  const res = await fetch(file.url, { signal, headers: whole ? {} : { Range: `bytes=${from}-${to}` } }).catch((error) => { throw dropped(error); });
  if (!res.ok) throw failure("http", `HTTP ${res.status}`, res.status === 408 || res.status >= 500);
  const data = await res.arrayBuffer().catch((error) => { throw dropped(error); });
  // algunos nodos de la CDN ignoran el Range y mandan el archivo completo (200)
  const expected = !whole && res.status === 200 ? file.bytes : partSize(file, i);
  if (data.byteLength !== expected) throw failure("network", `HTTP ${res.status}, ${data.byteLength} de ${expected} bytes`, true);
  return data;
}

async function fetchPart(file, i, signal) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await requestPart(file, i, signal);
    } catch (error) {
      if (!error.brief || attempt === RETRY_WAITS.length || signal?.aborted) throw Object.assign(error, { file: fileName(file) });
      await wait(RETRY_WAITS[attempt]);
    }
  }
}

/** Los trozos desde el i que trae una respuesta: uno, o todos los que faltan si llegó el archivo completo. */
function split(file, i, received) {
  if (received.byteLength === partSize(file, i)) return [received];
  return Array.from({ length: partCount(file) - i }, (_, k) => received.slice((i + k) * PART, (i + k) * PART + partSize(file, i + k)));
}

/** El trozo guardado, solo si está entero. */
async function storedPart(cache, file, i) {
  const buffer = await cache?.match(partKey(file, i)).then((r) => r?.arrayBuffer()).catch(() => null);
  return buffer?.byteLength === partSize(file, i) ? buffer : null;
}

// un archivo que no coincide se borra: si no, fallaría en cada reintento
async function verify(cache, file, data) {
  if (!file.sha256 || !globalThis.crypto?.subtle) return;
  if (hex(await crypto.subtle.digest("SHA-256", data)) === file.sha256) return;
  for (let i = 0; i < partCount(file); i++) await cache?.delete(partKey(file, i)).catch(() => {});
  throw Object.assign(failure("damaged", "SHA-256 no coincide"), { file: fileName(file) });
}

/**
 * Entrega cada archivo completo como ArrayBuffer; onBytes(n, saved) avisa el
 * avance y si ese trozo ya estaba guardado.
 * unsaved dice por qué algo no se pudo guardar (sin espacio, por ejemplo).
 */
export async function download(files, onBytes, signal) {
  let unsaved = "caches" in globalThis ? "" : "sin caché";
  const skip = (error) => { unsaved = named(error); return null; };
  const cache = "caches" in globalThis ? await caches.open(CACHE).catch(skip) : null;
  const out = {};
  for (const [name, file] of Object.entries(files)) {
    const data = new Uint8Array(file.bytes);
    for (let i = 0; i < partCount(file);) {
      const stored = await storedPart(cache, file, i);
      for (const buffer of stored ? [stored] : split(file, i, await fetchPart(file, i, signal))) {
        // sin espacio en disco la voz funciona igual, solo que no queda guardada
        if (!stored) await cache?.put(partKey(file, i), new Response(buffer.slice(0))).catch(skip);
        data.set(new Uint8Array(buffer), i * PART);
        onBytes?.(buffer.byteLength, !!stored);
        i++;
      }
    }
    await verify(cache, file, data);
    out[name] = data.buffer;
  }
  return { files: out, unsaved };
}
