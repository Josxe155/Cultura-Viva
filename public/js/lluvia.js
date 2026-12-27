import { cieloGuayaquil } from "./jardin-cielo.mjs";
import { horaServidor } from "./viva-db.js";

const localTime = new Intl.DateTimeFormat("es-EC", {
  timeZone: "America/Guayaquil", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

// Una mezcla por jardín. Cada pista conserva su instancia y su posición.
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
    const valley = panel.querySelector(".valley");
    const clockLabel = panel.querySelector(".garden-time");
    if (!valley || !clockLabel) return;

    const now = horaServidor();
    const { light, sun, x, y } = cieloGuayaquil(now);
    if (valley.dataset.light !== light) valley.dataset.light = light;
    valley.toggleAttribute("data-sun", sun);
    valley.style.setProperty("--solar-x", x.toFixed(2) + "%");
    valley.style.setProperty("--solar-y", y.toFixed(2) + "%");
    const label = localTime.format(now) + " · Guayaquil";
    if (clockLabel.textContent !== label) clockLabel.textContent = label;

    const rain = sky === 1 ? "suave" : sky === 2 ? "fuerte" : null;
    const desired = rain
      ? [[`/assets/lluvia/${rain}.mp3`, sky === 1 ? .31 : .50]]
      : [[`/assets/huerto-audio/${light === "noche" ? "noche" : "aves"}.mp3`, light === "noche" ? .22 : .29]];
    if (!rain && fountain) desired.push(["/assets/huerto-audio/fuente.mp3", .21]);
    for (const [file, track] of tracks) {
      if (desired.some(([src]) => src === file)) continue;
      tracks.delete(file);
      track.audio.unload();
    }
    const volume = Number(html.dataset.volumen ?? 100) / 100;
    if (hidden || document.hidden || html.classList.contains("sin-jardin") || !volume) {
      for (const track of tracks.values()) {
        if (!track.paused && track.id != null) {
          track.paused = true;
          track.audio.pause(track.id);
        }
      }
      return;
    }

    if (!window.Howl) return;
    for (const [file, level] of desired) {
      const target = volume * level;
      let track = tracks.get(file);
      if (!track) {
        track = { id: null, paused: false, waiting: false };
        track.audio = new window.Howl({
          src: [file], loop: true, volume: target, onload: sync,
          onplayerror() {
            track.waiting = true;
            track.paused = true;
            track.audio.once("unlock", () => {
              track.waiting = false;
              sync();
            });
          },
        });
        tracks.set(file, track);
      }
      track.audio.volume(target);
      if (track.audio.state() !== "loaded" || track.waiting) continue;
      if (track.id == null || track.paused) {
        track.paused = false;
        track.id = track.audio.play(track.id ?? undefined);
      }
    }
  }

  const observer = new MutationObserver(sync);
  observer.observe(html, { attributes: true, attributeFilter: ["class", "data-volumen"] });
  observer.observe(panel.parentElement, { childList: true });
  document.addEventListener("visibilitychange", sync, options);
  window.addEventListener("pagehide", () => { hidden = true; sync(); }, options);
  window.addEventListener("pageshow", () => { hidden = false; sync(); }, options);
  const clock = setInterval(sync, 10000);

  function dispose() {
    events.abort();
    observer.disconnect();
    clearInterval(clock);
    for (const track of tracks.values()) track.audio.unload();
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
