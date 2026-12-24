// La síntesis corre aquí, fuera del hilo del juego, con a lo más dos hilos.
import { ORT_BASE, manifest, totalBytes } from "./model.js";
import { download } from "./download.js";
import { createSupertonic } from "./supertonic.js";
import { master } from "./master.js";

let engine = null, steps = 5;
const abort = new AbortController();

async function loadRuntime(backend, binary) {
  const ort = await import(`${ORT_BASE}ort.${backend === "webgpu" ? "webgpu" : "wasm"}.min.mjs`);
  ort.env.wasm.wasmPaths = ORT_BASE;
  ort.env.wasm.wasmBinary = binary;
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(2, navigator.hardwareConcurrency || 1) : 1;
  ort.env.logLevel = "error";
  return ort;
}

async function load(backend) {
  const files = manifest(backend), total = totalBytes(backend);
  let loaded = 0, told = 0;
  const data = await download(files, (n) => {
    loaded += n;
    if (loaded - told > total / 200 || loaded === total) postMessage({ type: "progress", loaded: (told = loaded), total });
  }, abort.signal);
  postMessage({ type: "starting" });

  const ort = await loadRuntime(backend, data.runtime);
  const json = (buffer) => JSON.parse(new TextDecoder().decode(buffer));
  const options = { executionProviders: [backend], graphOptimizationLevel: "all", intraOpNumThreads: 2, interOpNumThreads: 1 };
  const sessions = {};
  for (const name of ["duration", "encoder", "estimator", "vocoder"]) {
    sessions[name] = await ort.InferenceSession.create(new Uint8Array(data[name]), options);
    data[name] = null;
  }
  const styles = {};
  for (const [name, buffer] of Object.entries(data)) {
    if (!/^[FM]\d$/.test(name)) continue;
    const j = json(buffer), t = (x) => new ort.Tensor("float32", Float32Array.from(x.data.flat(Infinity)), x.dims);
    styles[name] = { ttl: t(j.style_ttl), dp: t(j.style_dp) };
  }
  engine = createSupertonic(ort, { sessions, styles, config: json(data.config), indexer: json(data.indexer) });
  steps = backend === "webgpu" ? 5 : 4;

  // la primera pasada compila; la segunda dice si el equipo alcanza
  await engine.say("Buenas tardes.", { steps });
  const start = performance.now();
  const probe = await engine.say("Los competidores se acomodan.", { steps });
  const rtf = (performance.now() - start) / 1000 / (probe.length / engine.rate);
  postMessage({ type: "ready", backend, rtf });
}

let queue = Promise.resolve();
onmessage = ({ data }) => {
  if (data.type === "load") {
    load(data.backend).catch((error) => postMessage({ type: "error", message: String(error?.message ?? error) }));
  } else if (data.type === "say") {
    queue = queue.then(async () => {
      try {
        const pcm = master(await engine.say(data.text, { voice: data.voice, speed: data.speed, steps }), engine.rate);
        postMessage({ type: "said", id: data.id, pcm, rate: engine.rate }, [pcm.buffer]);
      } catch (error) {
        postMessage({ type: "failed", id: data.id, message: String(error?.message ?? error) });
      }
    });
  }
};
