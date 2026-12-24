// Controles propios sobre los nativos: el <select> sigue siendo quien guarda el
// valor (y quien avisa los cambios); en pantalla se ve como una fila de botones.

/** <svg> de un icono del juego (ver los <symbol> de index.html). */
export const icon = (name) => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;

const VALUE = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
const STEP = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

/** content(option) devuelve el HTML de cada botón; por defecto, su texto. */
export function segmented(select, content) {
  const group = document.createElement("div");
  group.className = "seg";
  group.dataset.for = select.id;
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-label", select.getAttribute("aria-label") ?? "");

  const sync = () => {
    const current = VALUE.get.call(select);
    for (const button of group.children) {
      const on = button.dataset.value === current;
      button.setAttribute("aria-checked", String(on));
      button.tabIndex = on ? 0 : -1;
    }
  };

  const render = () => {
    group.replaceChildren(...[...select.options].map((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("role", "radio");
      button.dataset.value = option.value;
      if (content) {
        button.innerHTML = content(option);
        button.setAttribute("aria-label", option.text);
        button.title = option.text;
      } else button.textContent = option.text;
      return button;
    }));
    sync();
  };

  const choose = (value) => {
    if (VALUE.get.call(select) === value) return;
    VALUE.set.call(select, value);
    sync();
    select.dispatchEvent(new Event("change", { bubbles: true }));
  };

  group.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (button) choose(button.dataset.value);
  });
  group.addEventListener("keydown", (e) => {
    if (!STEP[e.key]) return;
    e.preventDefault();
    const buttons = [...group.children];
    const next = buttons[(buttons.indexOf(e.target) + STEP[e.key] + buttons.length) % buttons.length];
    next.focus();
    choose(next.dataset.value);
  });

  // los valores que el código asigna a mano también se ven
  Object.defineProperty(select, "value", {
    get: () => VALUE.get.call(select),
    set: (value) => { VALUE.set.call(select, value); sync(); },
  });
  new MutationObserver(render).observe(select, { childList: true });
  select.addEventListener("change", sync);

  select.hidden = true;
  select.after(group);
  render();
}
