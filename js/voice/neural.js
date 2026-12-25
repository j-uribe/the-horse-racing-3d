// Voz neuronal vista desde el juego: descarga, estado y una cola de síntesis en
// la que lo más urgente pasa primero.
import { manifest, totalBytes } from "./model.js";
import { missingBytes } from "./download.js";

const BUSY_FLAG = "thr-voice-loading"; // si la pestaña muere cargando, no se vuelve a cargar sola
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
  return null;
}

const CAUSES = {
  network: "La conexión se cortó durante la descarga. Lo que alcanzó a bajar queda guardado.",
  http: "El servidor de la descarga no entregó un archivo. Prueba en unos minutos.",
  damaged: "Un archivo guardado estaba dañado y se borró.",
  storage: "No se pudo guardar ni armar la descarga en este navegador.",
  runtime: "No se pudo cargar el motor de la voz. Revisa la conexión o el bloqueador de contenido.",
  model: "La voz se descargó, pero este navegador no pudo ponerla en marcha.",
  memory: "A este navegador le faltó memoria para la voz neuronal. Cierra otras pestañas.",
};

/** La causa en palabras simples, con un detalle corto para copiar si hay que rastrearla. */
function explain(kind, detail = "") {
  const fetching = /fetch|network|dynamically imported/i.test(detail);
  const cause = /memory|allocation/i.test(detail) ? "memory" : kind === "model" && fetching ? "runtime" : kind;
  return `${CAUSES[cause] ?? CAUSES.model} (Detalle: ${detail})`;
}

export class NeuralVoice {
  /** onStatus({ state, progress, message }): state es off, loading, ready u off con mensaje. */
  constructor(onStatus) {
    this.onStatus = onStatus;
    this.state = "off";
    this.stage = null; // qué se está preparando: { name, done, total, cached }
    // recargar o cerrar no es caerse: solo una caída deja la marca
    this.crashed = !!stored(BUSY_FLAG);
    this.message = this.crashed ? "El navegador se cerró mientras preparaba la voz." : "";
    this.unsaved = "";
    globalThis.addEventListener?.("pagehide", () => { if (this.worker) store(BUSY_FLAG, null); });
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
    this.stage = null;
    this.crashed = false;
    this.set("loading");
    const backend = await detectBackend();
    if (this.state !== "loading") return; // se canceló mientras tanto
    navigator.storage?.persist?.().catch(() => {});
    this.start(backend);
  }

  start(backend) {
    this.worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
    const fail = (message, gpuMayBeAtFault) => {
      this.kill();
      // con la tarjeta de video falló: queda la vía lenta, que ya no descarga casi nada
      if (gpuMayBeAtFault && backend === "webgpu" && this.state === "loading") return this.start("wasm");
      this.set("off", message);
    };
    this.worker.onerror = (event) => fail(`No se pudo iniciar la voz neuronal. Recarga la página. (Detalle: ${event.message || "worker"} · ${backend})`, true);
    this.worker.onmessage = ({ data }) => {
      if (data.type === "stage") {
        this.stage = data.stage;
        if (data.stage.name !== "files") store(BUSY_FLAG, "1");
        this.set("loading");
      }
      else if (data.type === "ready") {
        store(BUSY_FLAG, null);
        this.backend = data.backend;
        this.unsaved = data.unsaved;
        this.rtf = data.rtf;
        if (data.rtf > 0.9) { this.kill(); return this.set("off", "Este equipo sintetiza demasiado lento para la voz neuronal."); }
        this.set("ready");
        this.next();
      } else if (data.type === "error") {
        store(BUSY_FLAG, null);
        console.warn(`Voz neuronal (${backend}, ${data.kind}): ${data.detail}`);
        fail(explain(data.kind, `${data.detail} · ${backend}`), data.kind === "model" || data.kind === "runtime");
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
