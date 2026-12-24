// Qué se descarga para la voz neuronal: Supertonic 2 (modelo OpenRAIL-M de
// Supertone) con ONNX Runtime Web. Versiones y tamaños fijos: si cambian, cambia
// también la caché.
export const ORT_BASE = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
export const MODEL_BASE = "https://huggingface.co/Supertone/supertonic-2/resolve/75e6727618a02f323c720cba9478152d4bc16ca4/";
export const CACHE = "thr-voice-supertonic2-v1";
export const PART = 8 * 1024 * 1024;

export const VOICES = ["F1", "F2", "F3", "F4", "F5", "M1", "M2", "M3", "M4", "M5"];
const VOICE_BYTES = [420050, 420293, 419887, 419642, 419709, 420510, 420285, 420005, 419957, 419619];

// con sha256 se comprueba que lo guardado no esté dañado
const model = (path, bytes, sha256) => ({ url: MODEL_BASE + path, bytes, sha256 });

/** Archivos necesarios según dónde se vaya a sintetizar ("webgpu" o "wasm"). */
export function manifest(backend) {
  return {
    runtime: backend === "webgpu"
      ? { url: `${ORT_BASE}ort-wasm-simd-threaded.jsep.wasm`, bytes: 21872216 }
      : { url: `${ORT_BASE}ort-wasm-simd-threaded.wasm`, bytes: 11210254 },
    config: model("onnx/tts.json", 8699),
    indexer: model("onnx/unicode_indexer.json", 262196),
    duration: model("onnx/duration_predictor.onnx", 1521526, "6d556b3691165c364be91dc0bd894656b5949f5acd2750d8ec2f954010845011"),
    encoder: model("onnx/text_encoder.onnx", 27431318, "dd5f535ed629f7df86071043e15f541ce1b2ab7f1bdbce4c7892b307bca79fa3"),
    estimator: model("onnx/vector_estimator.onnx", 132471364, "105e9d66fd8756876b210a6b4aa03fc393b1eaca3a8dadcc8d9a3bc785c86a35"),
    vocoder: model("onnx/vocoder.onnx", 101405066, "19bd51f47a186069c752403518a40f7ea4c647455056d2511f7249691ecddf7c"),
    ...Object.fromEntries(VOICES.map((name, i) => [name, model(`voice_styles/${name}.json`, VOICE_BYTES[i])])),
  };
}

export const totalBytes = (backend) => Object.values(manifest(backend)).reduce((sum, f) => sum + f.bytes, 0);
export const partCount = (file) => Math.ceil(file.bytes / PART);
export const partKey = (file, i) => `${file.url}?part=${i}`;
