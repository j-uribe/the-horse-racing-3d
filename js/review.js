// Sala VAR: revisar la carrera ya corrida. Como todo sale de la semilla, se puede
// ir a cualquier instante; aquí viven los controles y los gestos de cámara.
import { icon } from "./controls.js";

const $ = (id) => document.getElementById(id);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const START = { yaw: -1.25, pitch: 0.22, dist: 13 };

/** onExit: volver a los resultados; isActive: si la sala está abierta. */
export function createReview({ scene, onExit, isActive }) {
  const slider = $("review-time"), playButton = $("review-play"), follow = $("review-follow"), speed = $("review-speed");
  const state = { t: 0, end: 1, playing: true, view: { ...START } };

  const setPlaying = (on) => {
    state.playing = on;
    playButton.innerHTML = icon(on ? "pause" : "play");
    playButton.setAttribute("aria-label", on ? "Pausar" : "Reproducir");
  };
  const show = () => {
    slider.value = String(Math.round((state.t / state.end) * 1000));
    $("review-clock").textContent = `${state.t.toFixed(1)} s`;
  };
  const seek = (t) => {
    state.t = clamp(t, 0, state.end);
    scene.seek(state.t);
    show();
  };
  const zoom = (factor) => (state.view.dist = clamp(state.view.dist * factor, 4, 70));

  playButton.addEventListener("click", () => {
    if (!state.playing && state.t >= state.end) seek(0);
    setPlaying(!state.playing);
  });
  slider.addEventListener("input", () => { setPlaying(false); seek((slider.value / 1000) * state.end); });
  follow.addEventListener("change", () => (scene.followIdx = follow.value === "" ? null : Number(follow.value)));
  $("review-exit").addEventListener("click", onExit);

  // arrastrar gira; rueda o pellizco acerca
  const screen = $("screen"), touches = new Map();
  screen.addEventListener("pointerdown", (e) => {
    if (!isActive() || e.target.closest("button, input, select, .board, .review-bar")) return;
    screen.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  screen.addEventListener("pointermove", (e) => {
    const last = touches.get(e.pointerId);
    if (!last || !isActive()) return;
    const before = touches.size > 1 ? spread() : 0;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size > 1) return zoom(before / Math.max(1, spread()));
    state.view.yaw -= (e.clientX - last.x) * 0.008;
    state.view.pitch = clamp(state.view.pitch + (e.clientY - last.y) * 0.005, 0.02, 1.45);
  });
  for (const type of ["pointerup", "pointercancel"]) screen.addEventListener(type, (e) => touches.delete(e.pointerId));
  screen.addEventListener("wheel", (e) => {
    if (!isActive()) return;
    e.preventDefault();
    zoom(Math.exp(e.deltaY * 0.0012));
  }, { passive: false });

  return {
    state,
    open(race) {
      state.end = race.endT;
      Object.assign(state.view, START);
      follow.replaceChildren(new Option("Todo el pelotón", ""), ...race.horses.map((h) => {
        const option = new Option(`${h.num} · ${h.name}`, h.idx);
        Object.assign(option.dataset, { num: h.num, bg: h.cloth[0], fg: h.cloth[1] });
        return option;
      }));
      follow.value = scene.followIdx == null ? "" : String(scene.followIdx);
      speed.value = "0.5";
      setPlaying(true);
      seek(race.horses[race.order[0]].finishT - race.duration * 0.12);
      $("review-bar").hidden = false;
      screen.classList.add("reviewing");
    },
    close() {
      $("review-bar").hidden = true;
      screen.classList.remove("reviewing");
      touches.clear();
    },
    toggle: () => playButton.click(),
    step: (seconds) => { setPlaying(false); seek(state.t + seconds); },
    /** Avanza el reloj; devuelve cuánto se movió. */
    tick(dt) {
      follow.value = scene.followIdx == null ? "" : String(scene.followIdx); // la tabla también elige
      if (!state.playing) return 0;
      const next = Math.min(state.end, state.t + dt * Number(speed.value)), moved = next - state.t;
      state.t = next;
      if (next >= state.end) setPlaying(false);
      show();
      return moved;
    },
  };
}
