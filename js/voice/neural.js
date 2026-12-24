// Voz neuronal vista desde el juego: descarga, estado y una cola de síntesis en
// la que lo más urgente pasa primero.
import { manifest, totalBytes } from "./model.js";
import { missingBytes } from "./download.js";

const BUSY_FLAG = "thr-voice-loading"; // si la pestaña muere cargando, no se insiste
const KEEP = 400; // frases sintetizadas que se guardan en memoria
const store = (key, value) => { try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, value); } catch {} };
const stored = (key) => { try { return localStorage.getItem(key); } catch { return null; } };

export async function detectBackend() {
  const adapter = await navigator.gpu?.requestAdapter().catch(() => null);
  return adapter && !adapter.info?.isFallbackAdapter ? "webgpu" : "wasm";
}

// equipos donde cargar un modelo así puede cerrar la pestaña
function unfit() {
  if (typeof Worker === "undefined" || typeof WebAssembly === "undefined") return "Este navegador no puede usar la voz neuronal.";
  if ((navigator.deviceMemory ?? 8) < 4) return "A este equipo le falta memoria para la voz neuronal.";
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) return "En iPhone y iPad se usa la voz del sistema.";
  if (stored(BUSY_FLAG)) return "La voz neuronal cerró el navegador la última vez.";
  return null;
}

export class NeuralVoice {
  /** onStatus({ state, progress, message }): state es off, loading, ready u off con mensaje. */
  constructor(onStatus) {
    this.onStatus = onStatus;
    this.state = "off";
    this.progress = 0;
    this.message = "";
    this.worker = null;
    this.audio = new Map(); // clave → { pcm, rate }
    this.jobs = []; // pendientes, el primero es el siguiente
    this.running = null;
  }

  get ready() { return this.state === "ready"; }

  /** ¿Este equipo no puede con ella? Entonces ni se ofrece. */
  get unfit() { return !!unfit(); }

  set(state, message = "") {
    this.state = state;
    this.message = message;
    this.onStatus?.(this);
  }

  async size() { return totalBytes(await detectBackend()); }

  async missing() { return missingBytes(manifest(await detectBackend())); }

  async enable() {
    if (this.state === "loading" || this.ready) return;
    const problem = unfit();
    if (problem) return this.set("off", problem);
    this.progress = 0;
    this.set("loading");
    const backend = await detectBackend();
    if (this.state !== "loading") return; // se canceló mientras tanto
    navigator.storage?.persist?.().catch(() => {});
    this.start(backend);
  }

  start(backend) {
    this.worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
    const fail = (message) => {
      this.kill();
      // con la tarjeta de video falló: queda la vía lenta, que ya no descarga casi nada
      if (backend === "webgpu" && this.state === "loading") return this.start("wasm");
      this.set("off", message);
    };
    this.worker.onerror = () => fail("No se pudo iniciar la voz neuronal.");
    this.worker.onmessage = ({ data }) => {
      if (data.type === "progress") { this.progress = data.loaded / data.total; this.set("loading"); }
      else if (data.type === "starting") { this.progress = 1; store(BUSY_FLAG, "1"); this.set("loading"); }
      else if (data.type === "ready") {
        store(BUSY_FLAG, null);
        this.backend = data.backend;
        this.rtf = data.rtf;
        if (data.rtf > 0.9) { this.kill(); return this.set("off", "Este equipo sintetiza demasiado lento; se usa la voz del sistema."); }
        this.set("ready");
        this.next();
      } else if (data.type === "error") {
        store(BUSY_FLAG, null);
        fail(/descarga|fetch|network/i.test(data.message) ? "Se cortó la descarga. Vuelve a encender la voz para seguir donde quedó." : "La voz neuronal no funcionó en este equipo.");
      } else this.finish(data);
    };
    this.worker.postMessage({ type: "load", backend });
  }

  kill() {
    this.worker?.terminate();
    this.worker = null;
    store(BUSY_FLAG, null);
    for (const job of [...this.jobs, ...(this.running ? [this.running] : [])]) job.resolve(null);
    this.jobs = [];
    this.running = null;
  }

  disable() {
    this.kill();
    this.set("off");
  }

  key({ text, voice, speed }) { return `${voice}|${speed.toFixed(2)}|${text}`; }

  /** El audio ya sintetizado, si lo hay. */
  peek(item) { return this.audio.get(this.key(item)) ?? null; }

  /** Pide una frase; urgent la pone al frente. Devuelve { pcm, rate } o null. */
  request(item, urgent = false) {
    const key = this.key(item);
    if (this.audio.has(key)) return Promise.resolve(this.audio.get(key));
    let job = this.running?.key === key ? this.running : this.jobs.find((j) => j.key === key);
    if (!job) {
      job = { key, item };
      job.promise = new Promise((resolve) => (job.resolve = resolve));
      this.jobs.push(job);
    }
    if (urgent && job !== this.running) this.jobs = [job, ...this.jobs.filter((j) => j !== job)];
    this.next();
    return job.promise;
  }

  /** Deja en cola, en este orden, lo que se va a decir en la carrera que parte. */
  prepare(items) {
    for (const job of this.jobs) job.resolve(null); // lo de la carrera anterior ya no importa
    this.jobs = [];
    for (const item of items) this.request(item);
  }

  next() {
    if (!this.ready || this.running || !this.jobs.length) return;
    const job = (this.running = this.jobs.shift());
    this.worker.postMessage({ type: "say", id: job.key, ...job.item });
  }

  finish(data) {
    const job = this.running;
    this.running = null;
    if (job && data.id === job.key) {
      const audio = data.type === "said" ? { pcm: data.pcm, rate: data.rate } : null;
      if (audio) {
        this.audio.set(job.key, audio);
        if (this.audio.size > KEEP) this.audio.delete(this.audio.keys().next().value);
      }
      job.resolve(audio);
    }
    this.next();
  }
}
