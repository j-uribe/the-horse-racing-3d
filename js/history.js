// Libro de registros: los últimos sorteos hechos en este navegador, con el
// enlace para volver a verlos y la cuenta de triunfos.
export const LIMIT = 30;

/** Agrega al principio; repetir una carrera (mismo enlace) no la duplica. */
export const addRecord = (records, record) => [record, ...records.filter((r) => r.link !== record.link)].slice(0, LIMIT);

/** [nombre, triunfos] del que más ha ganado al que menos. */
export const winTally = (records) =>
  Object.entries(records.reduce((tally, { order }) => ({ ...tally, [order[0]]: (tally[order[0]] ?? 0) + 1 }), {}))
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b, "es"));

const KEY = "thr-history";

export function loadRecords() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) ? saved.filter((r) => r?.order?.length && typeof r.link === "string") : [];
  } catch { return []; }
}

export function saveRecords(records) {
  try { localStorage.setItem(KEY, JSON.stringify(records)); } catch {}
}
