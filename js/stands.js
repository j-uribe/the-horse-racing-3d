// La tribuna eres tú: botones para aplaudir o tirar cosas a la pantalla mientras
// corren. Es solo alharaca; la carrera ni se entera.
const THROWS = {
  "👏": { count: 14, label: "Aplaudir" },
  "🎉": { count: 18, label: "Celebrar" },
  "🥕": { count: 8, label: "Tirar zanahorias" },
  "🍅": { count: 3, label: "Tirar tomates", splat: true },
};
const LIMIT = 90; // piezas en pantalla a la vez

const between = (a, b) => a + Math.random() * (b - a);

function piece(layer, emoji, frames, duration, fill = "forwards") {
  if (layer.childElementCount >= LIMIT) return;
  const el = document.createElement("span");
  el.textContent = emoji;
  el.style.fontSize = `${between(22, 38)}px`;
  layer.append(el);
  el.animate(frames, { duration, easing: "cubic-bezier(.2,.7,.4,1)", fill }).onfinish = () => el.remove();
}

function toss(layer, emoji, W, H) {
  const x = between(0.05, 0.95) * W, peak = between(0.1, 0.55) * H, drift = between(-70, 70), spin = between(-420, 420);
  piece(layer, emoji, [
    { transform: `translate(${x}px, ${H}px) rotate(0deg)`, opacity: 1 },
    { transform: `translate(${x + drift}px, ${peak}px) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${x + drift * 2}px, ${H}px) rotate(${spin}deg)`, opacity: 0.4 },
  ], between(1100, 1900));
}

// el tomate vuela hacia la cámara, se revienta y chorrea
function splat(layer, W, H) {
  const x = between(0.2, 0.75) * W, y = between(0.2, 0.55) * H;
  piece(layer, "🍅", [
    { transform: `translate(${W / 2}px, ${H}px) scale(.6)` },
    { transform: `translate(${x}px, ${y}px) scale(2.6) rotate(200deg)` },
  ], 420, "none");
  setTimeout(() => {
    const blot = document.createElement("i");
    blot.style.left = `${x}px`; blot.style.top = `${y}px`;
    layer.append(blot);
    blot.animate([
      { transform: "translate(-30%, -30%) scale(.3)", opacity: 0.95 },
      { transform: "translate(-30%, -30%) scale(1)", opacity: 0.92, offset: 0.12 },
      { transform: "translate(-30%, 10%) scale(1.05, 1.3)", opacity: 0 },
    ], { duration: 2400 }).onfinish = () => blot.remove();
  }, 400);
}

export function createStands({ bar, layer, onThrow }) {
  for (const [emoji, { label }] of Object.entries(THROWS)) {
    const button = document.createElement("button");
    button.type = "button"; button.textContent = emoji; button.title = label;
    button.setAttribute("aria-label", label);
    button.dataset.throw = emoji;
    bar.append(button);
  }
  bar.addEventListener("click", (e) => {
    const emoji = e.target.closest("button")?.dataset.throw;
    if (!emoji) return;
    e.stopPropagation();
    const { count, splat: messy } = THROWS[emoji];
    const { clientWidth: W, clientHeight: H } = layer;
    for (let i = 0; i < count; i++) setTimeout(() => (messy ? splat(layer, W, H) : toss(layer, emoji, W, H)), i * (messy ? 140 : 40));
    onThrow(emoji);
  });
}
