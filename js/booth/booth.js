// La cabina de transmisión: en el programa junto al relator elegido y, en
// carrera, en una esquina de la pantalla. Quien habla mueve la boca con el
// volumen de su voz y gesticula según la jugada.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { buildCharacter, flat } from "./characters.js";

const FRAME = 1 / 30;
const ease = (current, target, k, dt) => current + (target - current) * (1 - Math.exp(-k * dt));

export function createBooth({ root, announcer, style, cast }) {
  const canvas = root.querySelector("canvas");
  const plate = root.querySelector(".booth-name");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "low-power" });
  } catch {
    root.remove();
    return { update() {}, setTheme() {}, canvas: null };
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  camera.position.set(0, -0.02, 6.3);
  camera.lookAt(0, -0.2, 0);
  scene.add(new THREE.HemisphereLight("#fff6e8", "#4a3d55", 1.7));
  const key = new THREE.DirectionalLight("#ffffff", 1.6);
  key.position.set(-2, 3, 4);
  scene.add(key);

  // el fondo: paneles facetados, la mesa, el micrófono y la luz de "al aire"
  const wall = new THREE.PlaneGeometry(7, 6, 6, 5);
  const points = wall.attributes.position;
  for (let i = 0; i < points.count; i++) points.setZ(i, Math.sin(i * 12.9898) * 0.22);
  const wallMat = new THREE.MeshStandardMaterial({ color: "#204534", flatShading: true, roughness: 1 });
  const back = new THREE.Mesh(wall, wallMat);
  back.position.set(0, -0.2, -1.4);
  scene.add(back);
  const trim = new THREE.MeshStandardMaterial({ color: "#ffc93c", flatShading: true, roughness: 0.6 });
  const add = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };
  add(new THREE.BoxGeometry(5, 0.5, 0.9), flat("#3a2a20"), 0, -1.78, 0.75);
  add(new THREE.BoxGeometry(5, 0.09, 0.95), trim, 0, -1.5, 0.75);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), flat("#23262b"), 0.62, -1.25, 0.95).rotation.z = 0.35;
  add(new THREE.IcosahedronGeometry(0.17, 0), flat("#23262b", 0.4), 0.51, -0.94, 0.97);
  const lamp = add(new THREE.IcosahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: "#5a2420" }), 1.12, 0.86, -0.5);

  let shown = "", figure = null, name = "";
  let mouth = 0, excite = 0, shock = 0, arms = 0, enter = 1, time = 0, wait = 0, blinkAt = 2, idleLine = null, line = null;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let onScreen = true; // fuera de la página (al bajar en el programa) no se dibuja
  new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting)).observe(root);

  function show(styleKey, who) {
    const id = `${styleKey}|${who}`;
    if (id === shown) return;
    shown = id;
    if (figure) scene.remove(figure.root);
    figure = buildCharacter(styleKey, who);
    scene.add(figure.root);
    enter = 0;
    name = cast()[who].name;
    plate.textContent = name;
    canvas.setAttribute("aria-label", `Cabina: ${name}`);
  }

  function pose(dt) {
    time += dt;
    const talk = announcer.speaking();
    if (talk && talk.line !== idleLine) line = idleLine = talk.line;
    show(style(), talk ? talk.line.who ?? "lead" : shown.startsWith(style()) ? shown.split("|")[1] : "lead");

    const still = calm.matches;
    mouth = ease(mouth, talk?.mouth ?? 0, 28, dt);
    const heat = talk ? line.excite ?? 0 : 0;
    excite = ease(excite, heat, 5, dt);
    shock = ease(shock, talk && line.mood === "shock" ? 1 : 0, 8, dt);
    // brazos arriba: la llegada y los gritos
    arms = ease(arms, talk && !still && (line.pri >= 4 || heat >= 3) ? 1 : 0, 6, dt);
    enter = Math.min(1, enter + dt * 5);

    const move = still ? 0 : 1;
    const { head, body, eyes, brows, chin } = figure;
    const jump = arms * Math.abs(Math.sin(time * 9)) * 0.08;
    figure.root.position.y = (still ? 0 : (1 - enter) * -0.6) + jump;
    body.position.y = move * Math.sin(time * 1.7) * 0.015;
    head.position.set(0, move * (Math.sin(time * 1.7 + 0.5) * 0.025 + mouth * 0.05), 0);
    head.rotation.y = move * (0.12 + Math.sin(time * 0.6) * 0.16 * (1 - Math.min(1, excite / 2)));
    head.rotation.x = move * (Math.sin(time * 8) * 0.045 * excite * mouth - shock * 0.16);
    head.rotation.z = move * (Math.sin(time * 0.9) * 0.035 + Math.sin(time * 5) * 0.03 * excite);
    body.rotation.z = move * Math.sin(time * 4.3) * 0.02 * excite;

    if (time > blinkAt + 0.13) blinkAt = time + 1.8 + Math.abs(Math.sin(time * 37)) * 3;
    const blink = time > blinkAt ? 0.12 : 1;
    for (const eye of eyes) eye.scale.set(1, blink * (1 + shock * 0.45), 1);
    brows.forEach((brow, i) => {
      brow.position.y = 0.23 + excite * 0.02 + shock * 0.08;
      brow.rotation.z = (i ? 1 : -1) * (shock * 0.2 - excite * 0.07);
    });

    const open = Math.max(mouth, shock * 0.55);
    const m = figure.mouth;
    m.hole.scale.set(0.15 * m.width * (1 - open * 0.12), 0.025 + open * 0.14, 0.06);
    m.top.scale.x = 0.24 * m.width;
    m.bottom.scale.x = 0.2 * m.width;
    m.top.position.y = 0.035 + open * 0.045;
    m.bottom.position.y = -0.035 - open * 0.12;
    m.teeth.position.y = 0.022 + open * 0.035;
    m.teeth.scale.x = 0.16 * m.width;
    m.teeth.visible = open > 0.2;
    if (chin) chin.position.y = -open * 0.09;
    figure.arms.forEach((arm, i) => {
      const side = i ? 1 : -1, wave = Math.sin(time * 8 + i * 2.4) * 0.25 * arms;
      arm.rotation.z = side * (arms * 2.3 + excite * mouth * 0.25 + wave);
      arm.position.z = arms * 0.2;
    });
    lamp.material.color.set(talk && announcer.enabled ? "#ff4b3e" : "#5a2420");
    root.classList.toggle("talking", !!talk);
  }

  return {
    canvas,
    get name() { return name; },
    setTheme(theme) {
      wallMat.color.set(theme.surface);
      trim.color.set(theme.accent);
    },
    update(dt) {
      wait += dt;
      if (wait < FRAME - 0.004) return; // holgura: a 30 cuadros no debe saltarse uno de dos
      const step = Math.min(0.1, wait);
      wait = 0;
      if (!root.checkVisibility?.({ checkVisibilityCSS: true }) && root.checkVisibility) return;
      const size = canvas.clientWidth;
      if (!size || !onScreen) return;
      if (canvas.width !== Math.round(size * renderer.getPixelRatio()) || canvas.height !== Math.round(canvas.clientHeight * renderer.getPixelRatio())) {
        renderer.setSize(size, canvas.clientHeight, false);
        camera.aspect = size / canvas.clientHeight;
        camera.updateProjectionMatrix();
      }
      pose(step);
      renderer.render(scene, camera);
    },
  };
}
