// Los controles de la voz: encenderla, ver la descarga de la voz neuronal y
// escuchar una muestra. Encender la voz no descarga nada: la neuronal se baja
// solo con su botón, que dice cuánto pesa.
const $ = (id) => document.getElementById(id);
const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, on) => { try { localStorage.setItem(key, on ? "1" : "0"); } catch {} };
const megas = (bytes) => `${Math.round(bytes / 1e6)} MB`;
const metered = () => !!(navigator.connection?.saveData || navigator.connection?.type === "cellular");

/** La etapa en palabras; value es null cuando no hay cómo medirla. */
function describe(stage) {
  const { name, done, total, cached } = stage ?? {};
  if (name === "files") return { label: `1 de 4: ${cached ? "leyendo la voz guardada" : "descargando la voz"} (${Math.round((100 * done) / total)} %)`, value: done / total };
  if (name === "runtime") return { label: "2 de 4: cargando el motor", value: null };
  if (name === "sessions") return { label: `3 de 4: armando el modelo (${done} de ${total})`, value: done / total };
  if (name === "warmup") return { label: `4 de 4: primera prueba de voz (${done} de ${total})`, value: done / total };
  return { label: "empezando", value: null };
}

export function createVoicePanel({ neural, system, announcer, sound, isBusy, narrator, names, onReady }) {
  const switches = [$("opt-voice"), $("opt-voice-bar")];
  const status = $("voice-status"), text = $("voice-status-text"), bar = $("voice-progress"), action = $("voice-action");
  const prep = $("voice-prep"), prepText = $("voice-prep-text"), prepBar = $("voice-prep-bar"), retryButton = $("voice-prep-retry"), live = $("voice-prep-live");
  const barLabel = $("opt-voice-bar").parentElement.querySelector("span");
  let size = 0, missing = null, was = neural.state, announced = "";
  neural.size().then((bytes) => { size = bytes; update(); });
  const count = () => neural.missing().then((bytes) => { missing = bytes; update(); return bytes; });

  function setProgress(element, value) {
    if (value === null) element.removeAttribute("value");
    else element.value = value;
  }

  // junto a Largar: cuánto falta para que hable la voz neuronal. Largar nunca espera.
  function updatePrep(on, state) {
    const failed = state === "off" && !!neural.message;
    const shown = on && !neural.unfit && (state === "loading" || state === "ready" || failed);
    prep.hidden = !shown;
    const loading = shown && state === "loading";
    barLabel.textContent = loading ? "Voz…" : "Voz";
    barLabel.parentElement.title = loading ? "Preparando la voz neuronal; mientras, voz del sistema" : "Relato por voz";
    prepBar.hidden = !loading;
    retryButton.hidden = !failed;
    prep.classList.toggle("failed", failed);
    const { label, value } = describe(neural.stage);
    if (loading) setProgress(prepBar, value);
    prepText.textContent = loading ? `Preparando la voz ${label}. Puedes largar: mientras, voz del sistema.` : failed ? neural.message : "Voz lista";
    // el lector de pantalla solo oye el desenlace, no cada avance
    const outcome = !shown || loading ? "" : prepText.textContent;
    if (outcome !== announced) live.textContent = announced = outcome;
  }

  function update() {
    const on = announcer.enabled, state = neural.state;
    updatePrep(on, state);
    const stage = describe(neural.stage);
    status.hidden = !size;
    bar.hidden = state !== "loading";
    setProgress(bar, stage.value);
    action.hidden = state === "ready" || neural.unfit;
    const stored = missing === 0, partial = missing > 0 && missing < size;
    const retry = state === "off" && !!neural.message;
    const rest = partial ? `: faltan ${megas(missing)}` : "";
    action.textContent = state === "loading" ? "Cancelar" : retry ? `Reintentar${rest}` : stored ? "Activar voz neuronal" : partial ? `Seguir${rest}` : `Descargar ${megas(size)}`;
    if (state === "ready") {
      if (!neural.unsaved) missing = 0;
      text.textContent = neural.unsaved ? `Voz neuronal lista, pero no quedó guardada: la próxima vez habrá que bajarla de nuevo. (Detalle: ${neural.unsaved})` : "Voz neuronal lista. Se genera en este equipo.";
    } else if (state === "loading") {
      text.textContent = `Preparando la voz neuronal ${stage.label}. Mientras, voz del sistema.`;
    } else {
      const fallback = system.ok ? "Se usa la voz del sistema." : "Este navegador no tiene voz del sistema.";
      const offer = stored ? "La voz neuronal ya está guardada." : `Voz neuronal opcional: ${megas(size)}, una sola vez.`;
      const warning = !stored && metered() ? " Estás con datos móviles o ahorro de datos: mejor con Wi-Fi." : "";
      text.textContent = neural.message ? `${neural.message} ${fallback}` : [offer, on ? fallback : "", warning.trim()].filter(Boolean).join(" ");
    }
    if (state === "ready" && was !== "ready") onReady();
    const ended = was === "loading" && state === "off";
    was = state;
    if (ended) count(); // lo que alcanzó a bajar ya no se vuelve a pedir
  }

  function setVoice(on) {
    announcer.enabled = on;
    switches.forEach((box) => (box.checked = on));
    update();
  }

  /** Una jugada corta, para oír cómo suena el relator elegido. */
  function sample() {
    if (isBusy()) return;
    sound.init();
    const who = narrator(), [a = "Ana", b = "Benjamín"] = names();
    const fill = (line) => line.replace("{a}", a).replace("{b}", b).replace("{a}", a);
    announcer.say({
      text: fill(who.lines.lead[0]), pri: 3, excite: 2, now: true, force: true,
      then: [{ text: fill(who.sideLines.pick[0]), who: "side", pri: 2, force: true }],
    });
  }

  switches.forEach((box) => box.addEventListener("change", () => {
    write("thr-voice", box.checked);
    sound.init();
    setVoice(box.checked);
    if (!box.checked) return;
    // lo ya descargado se carga solo; lo demás espera al botón
    if (missing === 0 && !neural.crashed) neural.enable();
    else sample();
  }));
  action.addEventListener("click", () => {
    if (neural.state === "loading") return neural.disable();
    sound.init();
    if (!announcer.enabled) {
      write("thr-voice", true);
      setVoice(true);
    }
    neural.enable();
  });
  $("voice-sample").addEventListener("click", sample);
  retryButton.addEventListener("click", () => {
    sound.init();
    neural.enable();
  });

  // segunda visita: solo se carga sola si ya está entera en el equipo
  setVoice(read("thr-voice") === "1");
  count().then((bytes) => { if (bytes === 0 && announcer.enabled && !neural.crashed) neural.enable(); });

  return { update, sample };
}
