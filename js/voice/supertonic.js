// Inferencia de Supertonic 2 (texto → audio), siguiendo el ejemplo web oficial
// (MIT, Supertone). Recibe las sesiones ya creadas; no descarga nada.
import { mulberry32 } from "../rng.js";

const noise = (rnd) => Math.sqrt(-2 * Math.log(rnd() || 1e-4)) * Math.cos(2 * Math.PI * rnd());
const hash = (text) => [...text].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);

export function createSupertonic(ort, { sessions, config, indexer, styles }) {
  const { sample_rate: rate, base_chunk_size: base } = config.ae;
  const { chunk_compress_factor: factor, latent_dim: latent } = config.ttl;
  const chunk = base * factor, dim = latent * factor;
  const tensor = (data, dims) => new ort.Tensor("float32", data, dims);
  const ones = (n) => tensor(new Float32Array(n).fill(1), [1, 1, n]);
  const scalar = (v) => tensor(new Float32Array([v]), [1]);

  return {
    rate,
    async say(text, { voice = "M3", speed = 1.05, steps = 5 } = {}) {
      const style = styles[voice];
      let clean = text.normalize("NFKD");
      if (!/[.!?;:,]$/.test(clean)) clean += ".";
      const chars = [...`<es>${clean}</es>`];
      const ids = BigInt64Array.from(chars, (c) => BigInt(indexer[c.codePointAt(0)] ?? -1));
      const textIds = new ort.Tensor("int64", ids, [1, ids.length]);
      const textMask = ones(ids.length);
      const { duration } = await sessions.duration.run({ text_ids: textIds, style_dp: style.dp, text_mask: textMask });
      const seconds = duration.data[0] / speed;
      const { text_emb: emb } = await sessions.encoder.run({ text_ids: textIds, style_ttl: style.ttl, text_mask: textMask });

      const frames = Math.ceil((seconds * rate) / chunk);
      const rnd = mulberry32(hash(voice + text)); // la misma frase suena igual
      let x = Float32Array.from({ length: dim * frames }, () => noise(rnd));
      const mask = ones(frames);
      for (let step = 0; step < steps; step++) {
        const out = await sessions.estimator.run({
          noisy_latent: tensor(x, [1, dim, frames]), text_emb: emb, style_ttl: style.ttl, latent_mask: mask, text_mask: textMask,
          current_step: scalar(step), total_step: scalar(steps),
        });
        x = out.denoised_latent.data;
      }
      const { wav_tts: wav } = await sessions.vocoder.run({ latent: tensor(x, [1, dim, frames]) });
      return wav.data.slice(0, Math.floor(seconds * rate));
    },
  };
}
