// Cada mundo tiene sus colores (ver [data-world] en styles.css). Aquí se cambian
// y se leen para lo que se dibuja en canvas.
const read = (style, name) => style.getPropertyValue(name).trim();

export function applyTheme(world) {
  const root = document.documentElement;
  root.dataset.world = world;
  const style = getComputedStyle(root);
  const theme = {
    bg: read(style, "--bg"),
    surface: read(style, "--surface"),
    accent: read(style, "--accent"),
    accentInk: read(style, "--accent-ink"),
    text: read(style, "--text"),
  };
  document.querySelector('meta[name="theme-color"]').content = theme.bg;
  return theme;
}
