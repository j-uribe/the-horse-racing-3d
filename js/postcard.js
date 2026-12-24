// Postal: el cuadro que se está viendo, con sus nombres, en un marco con leyenda.
const WIDTH = 1600, BORDER = 46, FOOT = 190;

/** gl: canvas 3D recién dibujado; overlay: nombres y adornos encima. */
export function renderPostcard(gl, overlay, { title, subtitle }) {
  const inner = WIDTH - BORDER * 2, height = Math.round((inner * gl.height) / gl.width);
  const out = document.createElement("canvas");
  out.width = WIDTH; out.height = height + BORDER + FOOT;
  const c = out.getContext("2d");
  c.fillStyle = "#fbf7ec"; c.fillRect(0, 0, WIDTH, out.height);
  // el mismo estilo de imagen que se ve en pantalla (cine mudo, 8 bits…)
  c.filter = gl.style.filter || "none";
  c.imageSmoothingEnabled = gl.style.imageRendering !== "pixelated";
  c.drawImage(gl, BORDER, BORDER, inner, height);
  c.filter = "none"; c.imageSmoothingEnabled = true;
  c.drawImage(overlay, BORDER, BORDER, inner, height);
  c.fillStyle = "#1d241f"; c.textAlign = "left"; c.textBaseline = "alphabetic";
  c.font = "italic 700 62px Georgia, 'Times New Roman', serif";
  c.fillText(title, BORDER + 6, height + BORDER + 90, inner - 250);
  c.fillStyle = "#6b665a"; c.font = "30px Georgia, 'Times New Roman', serif";
  c.fillText(subtitle, BORDER + 6, height + BORDER + 145, inner - 250);
  // estampilla
  const x = WIDTH - BORDER - 170, y = height + BORDER + 26;
  c.setLineDash([10, 8]); c.strokeStyle = "#7b1e2b"; c.lineWidth = 4; c.strokeRect(x, y, 164, 138); c.setLineDash([]);
  c.textAlign = "center"; c.font = "70px serif"; c.fillText("🏇", x + 82, y + 82);
  c.fillStyle = "#7b1e2b"; c.font = "700 19px Georgia, serif"; c.fillText("HIPÓDROMO", x + 82, y + 118);
  return out;
}
