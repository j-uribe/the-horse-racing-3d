// Los controles de la voz: encenderla y escuchar una muestra del relator.
const $ = (id) => document.getElementById(id);
const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, on) => { try { localStorage.setItem(key, on ? "1" : "0"); } catch {} };

export function createVoicePanel({ system, announcer, sound, isBusy, narrator, names }) {
  const switches = [$("opt-voice"), $("opt-voice-bar")];
  $("voice-status").hidden = system.ok;

  function setVoice(on) {
    announcer.enabled = on;
    switches.forEach((box) => (box.checked = on));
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
    if (box.checked) sample();
  }));
  $("voice-sample").addEventListener("click", sample);
  setVoice(read("thr-voice") === "1");

  return { sample };
}
