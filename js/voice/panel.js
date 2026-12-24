// Los controles de la voz: encenderla, ver la descarga de la voz neuronal y
// escuchar una muestra. Encender la voz no descarga nada: la neuronal se baja
// solo con su botón, que dice cuánto pesa.
const $ = (id) => document.getElementById(id);
const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, on) => { try { localStorage.setItem(key, on ? "1" : "0"); } catch {} };
const megas = (bytes) => `${Math.round(bytes / 1e6)} MB`;
const metered = () => !!(navigator.connection?.saveData || navigator.connection?.type === "cellular");

export function createVoicePanel({ neural, system, announcer, sound, isBusy, narrator, names, onReady }) {
  const switches = [$("opt-voice"), $("opt-voice-bar")];
  const status = $("voice-status"), text = $("voice-status-text"), bar = $("voice-progress"), action = $("voice-action");
  let size = 0, stored = false, was = neural.state;
  neural.size().then((bytes) => { size = bytes; update(); });

  function update() {
    const on = announcer.enabled, state = neural.state;
    status.hidden = !size;
    bar.hidden = state !== "loading" || neural.progress >= 1;
    bar.value = neural.progress;
    action.hidden = state === "ready" || neural.unfit;
    action.textContent = state === "loading" ? "Cancelar" : stored ? "Activar voz neuronal" : `Descargar ${megas(size)}`;
    if (state === "ready") {
      stored = true;
      text.textContent = "Voz neuronal lista. Se genera en este equipo.";
    } else if (state === "loading") {
      text.textContent = neural.progress >= 1 ? "Preparando la voz neuronal…" : `Descargando voz neuronal: ${Math.round(neural.progress * 100)} % de ${megas(size)}. Mientras, voz del sistema.`;
    } else {
      const fallback = system.ok ? "Se usa la voz del sistema." : "Este navegador no tiene voz del sistema.";
      const offer = stored ? "La voz neuronal ya está guardada." : `Voz neuronal opcional: ${megas(size)}, una sola vez.`;
      const warning = !stored && metered() ? " Estás con datos móviles o ahorro de datos: mejor con Wi-Fi." : "";
      text.textContent = neural.message ? `${neural.message} ${fallback}` : `${offer} ${on ? fallback : ""}${warning}`.trim();
    }
    if (state === "ready" && was !== "ready") onReady();
    was = state;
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
    if (stored) neural.enable();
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

  // segunda visita: solo se carga sola si ya está entera en el equipo
  setVoice(read("thr-voice") === "1");
  neural.isStored().then((yes) => {
    stored = yes;
    update();
    if (yes && announcer.enabled) neural.enable();
  });

  return { update, sample };
}
