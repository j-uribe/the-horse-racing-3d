// La síntesis corre aquí, fuera del hilo del juego, con a lo más dos hilos.
import { ORT_BASE, manifest, totalBytes } from "./model.js";
import { download } from "./download.js";
import { createSupertonic } from "./supertonic.js";
import { master } from "./master.js";

let engine = null, steps = 5, loaded = 0;
const abort = new AbortController();

async function loadRuntime(backend, binary) {
  const ort = await import(`${ORT_BASE}ort.${backend === "webgpu" ? "webgpu" : "wasm"}.min.mjs`);
  ort.env.wasm.wasmPaths = ORT_BASE;
  ort.env.wasm.wasmBinary = binary;
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(2, navigator.hardwareConcurrency || 1) : 1;
  ort.env.logLevel = "error";
  return ort;
}

// la excepción en una línea, sin direcciones largas
const describe = (error) => {
  const name = error?.name && error.name !== "Error" ? `${error.name}: ` : "";
  return `${name}${error?.message ?? error}`.replace(/https?:\/\/\S*\/([^/?\s]*)\S*/g, "$1").slice(0, 80);
};
// anota en qué paso y con qué archivo falló, para explicarlo bien
const during = (kind, task, file) => Promise.resolve(task).catch((error) => {
  throw { kind: error?.kind ?? kind, detail: [error?.file ?? file, describe(error)].filter(Boolean).join(" · ") };
});

async function load(backend) {
  const files = manifest(backend), total = totalBytes(backend);
  let told = 0, cached = true;
  loaded = 0;
  const stage = (name, done, of) => postMessage({ type: "stage", stage: { name, done, total: of } });
  const { files: data, unsaved } = await during("storage", download(files, (n, saved) => {
    loaded += n;
    cached &&= saved;
    if (loaded - told > total / 200 || loaded === total) postMessage({ type: "stage", stage: { name: "files", done: (told = loaded), total, cached } });
  }, abort.signal));
  stage("runtime");

  const ort = await during("runtime", loadRuntime(backend, data.runtime), "onnxruntime");
  const json = (buffer) => JSON.parse(new TextDecoder().decode(buffer));
  const options = { executionProviders: [backend], graphOptimizationLevel: "all", intraOpNumThreads: 2, interOpNumThreads: 1 };
  const sessions = {};
  for (const [i, name] of ["duration", "encoder", "estimator", "vocoder"].entries()) {
    stage("sessions", i, 4);
    sessions[name] = await during("model", ort.InferenceSession.create(new Uint8Array(data[name]), options), name);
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
  stage("warmup", 0, 2);
  await during("model", engine.say("Buenas tardes.", { steps }));
  stage("warmup", 1, 2);
  const start = performance.now();
  const probe = await during("model", engine.say("Los competidores se acomodan.", { steps }));
  const rtf = (performance.now() - start) / 1000 / (probe.length / engine.rate);
  postMessage({ type: "ready", backend, rtf, unsaved });
}

let queue = Promise.resolve();
onmessage = ({ data }) => {
  if (data.type === "load") {
    load(data.backend).catch((error) => {
      const progress = `${Math.round(loaded / 1e6)}/${Math.round(totalBytes(data.backend) / 1e6)} MB`;
      postMessage({ type: "error", kind: error?.kind ?? "model", detail: `${error?.detail ?? describe(error)} · ${progress}` });
    });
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
