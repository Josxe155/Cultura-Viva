import { horaServidor } from "./viva-db.js";

// Una mezcla por jardín. El cielo del juego y la luz de Guayaquil son independientes.
const localTime = new Intl.DateTimeFormat("es-EC", {
  timeZone: "America/Guayaquil", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

let current;
export function ambiente(panel, sky, fountain) {
  if (!panel.isConnected) return;
  if (current?.panel === panel) {
    current.update(sky, fountain);
    return;
  }
  current?.dispose();

  const html = document.documentElement;
  const tracks = new Map();
  const events = new AbortController();
  const options = { signal: events.signal };
  let hidden = false;

  function sync() {
    if (events.signal.aborted) return;
    if (!panel.isConnected) return dispose();
    const time = localTime.format(horaServidor());
    const hour = Number(time.split(":")[0]);
    const light = hour < 6 || hour >= 19 ? "noche" : hour === 6 ? "amanecer" : hour === 18 ? "atardecer" : "dia";
    panel.querySelector(".valley").dataset.light = light;
    panel.querySelector(".garden-time").textContent = time + " · Guayaquil";
    const rain = sky === 1 ? "suave" : sky === 2 ? "fuerte" : null;
    const desired = rain
      ? [[`/assets/lluvia/${rain}.mp3`, sky === 1 ? .38 : .72]]
      : [[`/assets/huerto-audio/${light === "noche" ? "noche" : "aves"}.mp3`, light === "noche" ? .27 : .33]];
    if (!rain && fountain) desired.push(["/assets/huerto-audio/fuente.mp3", .23]);
    for (const [file, audio] of tracks) {
      if (desired.some(([src]) => src === file)) continue;
      tracks.delete(file);
      audio.unload();
    }
    const volume = Number(html.dataset.volumen ?? 100) / 100;
    if (hidden || document.hidden || html.classList.contains("sin-jardin") || !volume) {
      for (const audio of tracks.values()) audio.pause();
      return;
    }
    if (!window.Howl) return;
    for (const [file, level] of desired) {
      if (!tracks.has(file)) {
        const audio = new window.Howl({ src: [file], loop: true, volume: volume * level, onload: sync,
          onplayerror: () => audio.once("unlock", sync) });
        tracks.set(file, audio);
      }
      const audio = tracks.get(file);
      audio.volume(volume * level);
      if (audio.state() === "loaded" && !audio.playing()) audio.play();
    }
  }

  const observer = new MutationObserver(sync);
  observer.observe(html, { attributes: true, attributeFilter: ["class", "data-volumen"] });
  observer.observe(panel.parentElement, { childList: true });
  document.addEventListener("visibilitychange", sync, options);
  window.addEventListener("pagehide", () => { hidden = true; sync(); }, options);
  window.addEventListener("pageshow", () => { hidden = false; sync(); }, options);
  const clock = setInterval(sync, 15000);

  function dispose() {
    events.abort();
    observer.disconnect();
    clearInterval(clock);
    for (const audio of tracks.values()) audio.unload();
    current = null;
  }
  current = {
    panel, dispose,
    update(weather, hasFountain) {
      sky = weather;
      fountain = hasFountain;
      sync();
    },
  };
  sync();
}
