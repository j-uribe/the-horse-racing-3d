// Estilos de imagen de la transmisión: un filtro de color, la resolución de la
// escena y lo que se pinta encima. No tocan la carrera.
const noise = (a) => Math.random() * a;

function silentFilm(c, W, H, time) {
  // parpadeo del proyector
  c.fillStyle = `rgba(30,20,5,${0.03 + noise(0.07)})`;
  c.fillRect(0, 0, W, H);
  const edge = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.65);
  edge.addColorStop(0, "rgba(0,0,0,0)"); edge.addColorStop(1, "rgba(15,8,0,0.7)");
  c.fillStyle = edge; c.fillRect(0, 0, W, H);
  // grano, rayas y pelusas
  for (let i = 0; i < 160; i++) {
    c.fillStyle = i % 2 ? "rgba(255,245,220,0.28)" : "rgba(20,10,0,0.35)";
    c.fillRect(noise(W), noise(H), 1.5, 1.5);
  }
  c.strokeStyle = "rgba(255,248,225,0.35)"; c.lineWidth = 1;
  for (let i = 0; i < 2; i++) {
    const x = (Math.sin(time * (1.7 + i) + i * 4) * 0.5 + 0.5) * W + noise(3);
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x + noise(6) - 3, H); c.stroke();
  }
  c.fillStyle = "rgba(20,12,0,0.6)";
  if (Math.random() < 0.3) { c.beginPath(); c.arc(noise(W), noise(H), 1 + noise(4), 0, Math.PI * 2); c.fill(); }
}

function tape(c, W, H, time) {
  c.fillStyle = "rgba(0,0,0,0.16)";
  for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1.5);
  // banda de desajuste que sube por la pantalla
  const band = H - ((time * 70) % (H + 120));
  for (let i = 0; i < 90; i++) {
    c.fillStyle = `rgba(255,255,255,${noise(0.3)})`;
    c.fillRect(noise(W), band + noise(22), 6 + noise(40), 1.5);
  }
  c.font = "700 18px ui-monospace, Menlo, monospace";
  c.textAlign = "left"; c.textBaseline = "alphabetic";
  const clock = new Date(Math.floor(time) * 1000).toISOString().slice(11, 19);
  for (const [color, dx] of [["rgba(255,0,80,0.7)", -1.5], ["rgba(0,220,255,0.7)", 1.5], ["#fff", 0]]) {
    c.fillStyle = color;
    c.fillText("▶ PLAY", 16 + dx, H - 76);
    c.fillText(`SP ${clock}   24 DIC 1986`, 16 + dx, H - 54);
  }
}

export const LOOKS = {
  normal: { label: "Normal" },
  silent: { label: "Cine mudo 1920", filter: "grayscale(1) sepia(0.55) contrast(1.15) brightness(1.22)", paint: silentFilm },
  pixel: { label: "Videojuego 8 bits", filter: "saturate(1.5) contrast(1.15)", pixel: 1 / 5 },
  vhs: { label: "Cinta VHS", filter: "saturate(1.45) contrast(1.08) blur(0.7px)", paint: tape },
};
