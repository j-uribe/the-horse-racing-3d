// Deja cada frase pareja: sin los silencios de los extremos, al mismo volumen,
// sin saturar y con los bordes suavizados (sin chasquidos).
const TARGET_RMS = 0.11; // unos -19 dBFS
const CEILING = 0.89;

export function master(pcm, rate) {
  let first = 0, last = pcm.length - 1;
  while (first < last && Math.abs(pcm[first]) < 0.008) first++;
  while (last > first && Math.abs(pcm[last]) < 0.008) last--;
  const pad = Math.round(rate * 0.04);
  const out = pcm.slice(Math.max(0, first - pad), Math.min(pcm.length, last + pad * 2));

  let sum = 0, count = 0;
  for (const v of out) if (Math.abs(v) > 0.01) { sum += v * v; count++; } // solo lo que suena
  const gain = count ? Math.min(8, TARGET_RMS / Math.sqrt(sum / count)) : 1;
  const fade = Math.min(Math.round(rate * 0.008), out.length >> 1);
  for (let i = 0; i < out.length; i++) {
    const v = out[i] * gain;
    // los picos se doblan suavemente en vez de recortarse
    const knee = CEILING * 0.7, a = Math.abs(v);
    out[i] = a <= knee ? v : Math.sign(v) * (knee + (CEILING - knee) * Math.tanh((a - knee) / (CEILING - knee)));
  }
  for (let i = 0; i < fade; i++) { out[i] *= i / fade; out[out.length - 1 - i] *= i / fade; }
  return out;
}
