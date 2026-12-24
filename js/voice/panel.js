// Los controles de la voz: encenderla, ver la descarga de la voz neuronal y
// escuchar una muestra. La descarga parte solo si alguien enciende la voz.
const $ = (id) => document.getElementById(id);
const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, on) => { try { localStorage.setItem(key, on ? "1" : "0"); } catch {} };
const megas = (bytes) => `${Math.round(bytes / 1e6)} MB`;

export function createVoicePanel({ neural, system, announcer, sound, isBusy, narrator, names, onReady }) {
  const switches = [$("opt-voice"), $("opt-voice-bar")];
  const status = $("voice-status"), text = $("voice-status-text"), bar = $("voice-progress"), action = $("voice-action");
  let size = 0, was = neural.state;
  neural.size().then((bytes) => { size = bytes; update(); });

  function update() {
    const on = announcer.enabled, state = neural.state;
    status.hidden = !on;
    bar.hidden = state !== "loading" || neural.progress >= 1;
    bar.value = neural.progress;
    action.hidden = !on || state === "ready";
    action.textContent = state === "loading" ? "Cancelar" : "Descargar voz neuronal";
    if (state === "ready") text.textContent = "Voz neuronal lista. Se genera en este equipo.";
    else if (state === "loading") {
      text.textContent = neural.progress >= 1 ? "Preparando la voz neuronal…" : `Descargando voz neuronal: ${Math.round(neural.progress * 100)} % de ${megas(size)} (una sola vez). Mientras, voz del sistema.`;
    } else {
      const fallback = system.ok ? "Usando la voz del sistema." : "Este navegador no tiene voz del sistema.";
      text.textContent = neural.message ? `${neural.message} ${fallback}` : `${fallback} La neuronal suena mejor: ${megas(size)}, una sola vez.`;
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
    write("thr-neural", true);
    neural.enable().then(() => { if (neural.state !== "loading") sample(); });
  }));
  action.addEventListener("click", () => {
    const loading = neural.state === "loading";
    write("thr-neural", !loading);
    if (loading) neural.disable();
    else neural.enable();
  });
  $("voice-sample").addEventListener("click", sample);

  // segunda visita: si ya está guardada (o se cortó a medias y se había pedido), se retoma
  const wanted = read("thr-voice") === "1";
  setVoice(wanted);
  if (wanted) {
    if (read("thr-neural") === "1") neural.enable();
    else neural.isStored().then((yes) => { if (yes) neural.enable(); });
  }

  return { update, sample };
}
