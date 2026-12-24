// El T-Rex de la pista loca: el modelo de la montura, gigante y sin jinete.
import { buildHorse, poseHorse } from "./horse3d.js";

export const REX = { from: 540, until: 835, gap: 15, size: 5.2 };

/** template: cualquier competidor de la carrera (solo aporta lo que el modelo exige). */
export function buildRex(template) {
  const rex = buildHorse({ ...template, mount: "trex", num: 4 });
  for (const part of rex.gear) part.visible = false;
  rex.root.rotation.order = "YZX";
  rex.root.visible = false;
  return rex;
}

/** Zancada lenta y pesada; "born" (0..1) lo hace brotar del suelo. */
export function poseRex(rex, { time, born, standing }) {
  const phase = (time * 1.25) % 1;
  poseHorse(rex, { phase, run: standing ? 0.12 : 0.85, pitch: standing ? 0.16 : -0.04, headDrop: -0.12, slump: 0, drive: 1, time });
  rex.root.scale.setScalar(REX.size * born);
  return phase;
}
