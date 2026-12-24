// Fotos de los participantes. Se recortan y se guardan en este navegador (no se
// suben a ninguna parte) y solo se muestran junto al nombre de cada uno.
import { icon } from "./controls.js";

const KEY = "thr-faces";
const SIZE = 128;
const LIMIT = 40; // nombres con foto guardada

const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
};
const images = new Map();
let photos = read();

function picture(src) {
  const img = new Image();
  img.src = src;
  return img;
}

/** La foto de alguien, lista para dibujar en un canvas, o null. */
export function faceImage(name) {
  const src = photos[name];
  if (!src) return null;
  if (!images.has(src)) images.set(src, picture(src));
  const img = images.get(src);
  return img.complete && img.naturalWidth ? img : null;
}

export const faceSrc = (name) => photos[name] ?? null;

function store(next) {
  photos = Object.fromEntries(Object.entries(next).slice(-LIMIT));
  try { localStorage.setItem(KEY, JSON.stringify(photos)); } catch {} // sin espacio: queda solo por ahora
}

export function removeFace(name) {
  const { [name]: gone, ...rest } = photos;
  store(rest);
}

/** Recorta el centro de la imagen en un cuadrado chico. */
export async function setFace(name, file) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  // en las fotos verticales la cara suele estar más arriba del centro
  canvas.getContext("2d").drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) * 0.3, side, side, 0, 0, SIZE, SIZE);
  bitmap.close();
  const { [name]: previous, ...rest } = photos;
  store({ ...rest, [name]: canvas.toDataURL("image/jpeg", 0.85) });
}

/** La lista para elegir fotos, una fila por nombre. */
export function renderFaceList(list, names, onChange, onError) {
  list.replaceChildren(...names.map((name) => {
    const row = document.createElement("li");
    const src = faceSrc(name);
    const thumb = document.createElement(src ? "img" : "span");
    thumb.className = "face";
    if (src) { thumb.src = src; thumb.alt = ""; }
    const label = document.createElement("span");
    label.className = "who"; label.textContent = name;
    const pick = document.createElement("label");
    pick.className = "pick btn"; pick.textContent = src ? "Cambiar" : "Elegir foto";
    const input = document.createElement("input");
    input.type = "file"; input.accept = "image/*"; input.setAttribute("aria-label", `Foto de ${name}`);
    input.addEventListener("change", () => {
      if (input.files[0]) setFace(name, input.files[0]).then(onChange, onError);
    });
    pick.append(input);
    row.append(thumb, label, pick);
    if (src) {
      const drop = document.createElement("button");
      drop.type = "button"; drop.className = "btn icon"; drop.innerHTML = icon("close"); drop.setAttribute("aria-label", `Quitar la foto de ${name}`);
      drop.addEventListener("click", () => { removeFace(name); onChange(); });
      row.append(drop);
    }
    return row;
  }));
}
