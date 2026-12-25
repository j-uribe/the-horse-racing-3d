// Postal: el cuadro que se está viendo, con sus nombres, en un marco con leyenda.
const WIDTH = 1600, BORDER = 46, FOOT = 190;
// la cabeza de caballo de la marca (el mismo dibujo que el icono "horse")
const HORSE = "M4.5 22 6 15.5 4 11.5 7 5 8 1.5 11.5 4.5 16 6 21.5 13.5 20 17 16.5 16.5 12.5 13.5 12 15.5 15.5 22ZM12.5 8 14 10 15.5 8.8Z";

/** gl: canvas 3D recién dibujado; shade: la viñeta; overlay: nombres y adornos encima. */
export function renderPostcard(gl, shade, overlay, { title, subtitle, theme }) {
  const { bg = "#0d2018", accent = "#ffc93c", accentInk = "#231a00", text = "#f7f2e4" } = theme ?? {};
  const display = '"Chakra Petch", system-ui, sans-serif';
  const inner = WIDTH - BORDER * 2, height = Math.round((inner * gl.height) / gl.width);
  const out = document.createElement("canvas");
  out.width = WIDTH; out.height = height + BORDER + FOOT;
  const c = out.getContext("2d");
  c.fillStyle = bg; c.fillRect(0, 0, WIDTH, out.height);
  // el mismo estilo de imagen que se ve en pantalla (cine mudo, 8 bits…)
  c.filter = gl.style.filter || "none";
  c.imageSmoothingEnabled = gl.style.imageRendering !== "pixelated";
  c.drawImage(gl, BORDER, BORDER, inner, height);
  c.filter = "none"; c.imageSmoothingEnabled = true;
  c.drawImage(shade, BORDER, BORDER, inner, height);
  c.drawImage(overlay, BORDER, BORDER, inner, height);
  c.fillStyle = text; c.textAlign = "left"; c.textBaseline = "alphabetic";
  c.font = `700 64px ${display}`;
  c.fillText(title, BORDER + 6, height + BORDER + 90, inner - 250);
  c.fillStyle = accent; c.font = `600 30px ${display}`;
  c.fillText(subtitle, BORDER + 6, height + BORDER + 145, inner - 250);
  // estampilla
  const x = WIDTH - BORDER - 170, y = height + BORDER + 26;
  c.fillStyle = accent;
  c.beginPath(); c.moveTo(x + 22, y); c.lineTo(x + 164, y); c.lineTo(x + 164, y + 116); c.lineTo(x + 142, y + 138); c.lineTo(x, y + 138); c.lineTo(x, y + 22); c.fill();
  c.fillStyle = accentInk;
  c.save(); c.translate(x + 40, y + 10); c.scale(3.5, 3.5); c.fill(new Path2D(HORSE), "evenodd"); c.restore();
  c.textAlign = "center"; c.font = `700 19px ${display}`; c.fillText("HIPÓDROMO", x + 82, y + 122);
  return out;
}
