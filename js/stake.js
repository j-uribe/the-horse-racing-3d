// Lo que está en juego: un texto libre («paga el café») y a quién le toca.
// Solo lee el orden ya sorteado; no influye en él.
export const STAKE_MAX = 40;

export const cleanStake = (text) => String(text ?? "").replace(/\s+/g, " ").trim().slice(0, STAKE_MAX);

/** ranking: nombres del primero al último. Devuelve a quién le toca, o null si no hay nada en juego. */
export function stakeHolder(stake, ranking) {
  if (!stake?.text || !ranking.length) return null;
  return { name: ranking[stake.who === "last" ? ranking.length - 1 : 0], text: stake.text };
}
