// La lista de inscritos: un <textarea> normal (se puede pegar la lista entera)
// con el mandil de cada competidor al lado de su línea.
import { CLOTHS } from "./race.js";

const SEPARATORS = /[ \t]*[;,]+[ \t]*/g;
export const MAX_RUNNERS = 12;

export function createLineup({ field, cloths }) {
  const render = () => {
    let number = 0;
    cloths.replaceChildren(...field.value.split("\n").map((line) => {
      const item = document.createElement("li");
      if (!line.replace(SEPARATORS, "").trim()) item.className = "blank";
      else number++;
      const [bg, fg] = CLOTHS[Math.max(0, number - 1) % CLOTHS.length];
      item.innerHTML = `<span class="cloth" style="background:${bg};color:${fg}">${number}</span>`;
      if (number > MAX_RUNNERS) item.classList.add("over");
      return item;
    }));
    cloths.scrollTop = field.scrollTop;
  };

  // una lista separada por comas queda con un competidor por línea
  const split = () => {
    const next = field.value.replace(SEPARATORS, "\n");
    if (next === field.value) return;
    field.value = next;
    render();
  };

  field.addEventListener("scroll", () => (cloths.scrollTop = field.scrollTop));
  field.addEventListener("input", (e) => {
    if (e.inputType === "insertFromPaste" || e.inputType === "insertFromDrop") split();
    render();
  });
  field.addEventListener("blur", split);

  return { render: () => { split(); render(); } };
}
