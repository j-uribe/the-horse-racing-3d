// Duelo final al estilo anime: primeros planos de los punteros en franjas
// diagonales, con líneas de velocidad. Solo se dibuja: la carrera no cambia.

export const DUEL_SECONDS = 2.4;

// del retrato de estudio se recorta la cara del jinete y la cabeza de la montura
const CROP = { x: 0.32, y: 0.05, w: 0.66, h: 0.55 };

export function createDuel(root) {
  let timer = 0;

  const band = ({ portrait, name, cloth, num }, i) => {
    const el = document.createElement("div");
    el.className = "duel-band";
    el.style.setProperty("--silk", cloth[0]);
    el.style.setProperty("--ink", cloth[1]);
    el.style.setProperty("--delay", `${i * 0.13}s`);
    const shot = document.createElement("canvas");
    shot.width = 720; shot.height = Math.round((720 * CROP.h * portrait.height) / (CROP.w * portrait.width));
    shot.getContext("2d").drawImage(portrait, CROP.x * portrait.width, CROP.y * portrait.height, CROP.w * portrait.width, CROP.h * portrait.height, 0, 0, shot.width, shot.height);
    const tag = document.createElement("p");
    tag.innerHTML = `<b></b><span></span>`;
    tag.firstChild.textContent = num;
    tag.lastChild.textContent = name;
    el.append(shot, tag);
    return el;
  };

  const hide = () => {
    clearTimeout(timer);
    root.hidden = true;
    root.replaceChildren();
  };

  return {
    hide,
    /** contenders: [{ portrait, name, cloth: [fondo, tinta], num }] del primero hacia atrás. */
    show(contenders) {
      hide();
      const title = document.createElement("strong");
      title.textContent = contenders.length > 2 ? "¡TODOS POR TODO!" : "¡DUELO FINAL!";
      root.append(...contenders.map(band), title);
      root.hidden = false;
      timer = setTimeout(hide, DUEL_SECONDS * 1000);
    },
  };
}
