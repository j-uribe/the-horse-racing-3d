// La tribuna eres tú: botones para aplaudir o tirar cosas a la pantalla mientras
// corren. Es solo alharaca; la carrera ni se entera.
import { icon } from "./controls.js";

const THROWS = {
  clap: { count: 14, label: "Aplaudir", colors: ["#f2c9a0", "#c68e63", "#8d5a3b"] },
  party: { count: 18, label: "Celebrar", colors: ["#ffc93c", "#ff5cbc", "#46e5ff", "#7ee081"] },
  carrot: { count: 8, label: "Tirar zanahorias", colors: ["#ff8a1f"] },
  tomato: { count: 3, label: "Tirar tomates", colors: ["#e02d24"], splat: true },
};
const LIMIT = 90; // piezas en pantalla a la vez

const between = (a, b) => a + Math.random() * (b - a);

function piece(layer, what, frames, duration, fill = "forwards") {
  if (layer.childElementCount >= LIMIT) return;
  const { colors } = THROWS[what];
  const el = document.createElement("span");
  el.innerHTML = icon(what);
  el.style.width = el.style.height = `${between(26, 44)}px`;
  el.style.color = colors[Math.floor(Math.random() * colors.length)];
  layer.append(el);
  el.animate(frames, { duration, easing: "cubic-bezier(.2,.7,.4,1)", fill }).onfinish = () => el.remove();
}

function toss(layer, what, W, H) {
  const x = between(0.05, 0.95) * W, peak = between(0.1, 0.55) * H, drift = between(-70, 70), spin = between(-420, 420);
  piece(layer, what, [
    { transform: `translate(${x}px, ${H}px) rotate(0deg)`, opacity: 1 },
    { transform: `translate(${x + drift}px, ${peak}px) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${x + drift * 2}px, ${H}px) rotate(${spin}deg)`, opacity: 0.4 },
  ], between(1100, 1900));
}

// el tomate vuela hacia la cámara, se revienta y chorrea
function splat(layer, W, H) {
  const x = between(0.2, 0.75) * W, y = between(0.2, 0.55) * H;
  piece(layer, "tomato", [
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
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  for (const [what, { label }] of Object.entries(THROWS)) {
    const button = document.createElement("button");
    button.type = "button"; button.innerHTML = icon(what); button.title = label;
    button.setAttribute("aria-label", label);
    button.dataset.throw = what;
    bar.append(button);
  }
  bar.addEventListener("click", (e) => {
    const what = e.target.closest("button")?.dataset.throw;
    if (!what) return;
    e.stopPropagation();
    if (calm.matches) return onThrow(what); // sin movimiento, solo el sonido
    const { count, splat: messy } = THROWS[what];
    const { clientWidth: W, clientHeight: H } = layer;
    for (let i = 0; i < count; i++) setTimeout(() => (messy ? splat(layer, W, H) : toss(layer, what, W, H)), i * (messy ? 140 : 40));
    onThrow(what);
  });
}
