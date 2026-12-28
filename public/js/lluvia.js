import { cieloGuayaquil, flockMarkup } from "./jardin-cielo.mjs";
import { climaJardin } from "./jardin-clima.mjs";
import { dia } from "./avance.mjs";
import { horaServidor } from "./viva-db.js";

const localTime = new Intl.DateTimeFormat("es-EC", {
  timeZone: "America/Guayaquil", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

// Una mezcla por jardín. Cada pista conserva su instancia y su posición.
const weatherIcons = ["☀️", "🌦️", "🌧️", "☁️"];
const weatherNames = ["Despejado", "Lluvia suave", "Chubasco", "Nublado"];
function changeText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}
let current;
export function ambiente(panel, fountain) {
  if (!panel.isConnected) return;
  if (current?.panel === panel) {
    current.update(fountain);
    return;
  }
  current?.dispose();

  const html = document.documentElement;
  const tracks = new Map();
  const events = new AbortController();
  const options = { signal: events.signal };
  let hidden = false;
  let nextFlock = 0;
  const quietMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function sync() {
    if (events.signal.aborted) return;
    if (!panel.isConnected) return dispose();
    const valley = panel.querySelector(".valley");
    const clockLabel = panel.querySelector(".garden-time");
    if (!valley || !clockLabel) return;

    const now = horaServidor();
    const weather = climaJardin(now);
    const { sky } = weather;
    if (valley.dataset.sky !== String(sky)) valley.dataset.sky = sky;
    const card = panel.querySelector(".garden-weather");
    if (card) {
      if (card.dataset.sky !== String(sky)) card.dataset.sky = sky;
      changeText(card.querySelector(".garden-weather-icon"), weatherIcons[sky]);
      changeText(card.querySelector("[data-weather-label]"), weatherNames[sky]);
      const detail = weather.raining
        ? "Termina en " + Math.ceil((weather.end - now) / 60000) + " min"
        : "Próxima lluvia " + (dia(weather.next.start) > dia(now) ? "mañana" : "hoy") + " · " + localTime.format(weather.next.start);
      changeText(card.querySelector("[data-weather-time]"), detail);
      const risk = card.querySelector("[data-weather-risk]");
      const warn = Number(risk.dataset.wet) > 0 && weather.next.sky === 2;
      risk.hidden = !warn;
      valley.toggleAttribute("data-rain-risk", warn);
      if (warn) changeText(risk, "El chubasco puede encharcar los brotes húmedos. La cubierta protege el terreno.");
    }

    const { light, daylight, twilight, dawn, sun, x, y, moon, moonX, moonY } = cieloGuayaquil(now);
    if (valley.dataset.light !== light) valley.dataset.light = light;
    valley.toggleAttribute("data-sun", sun);
    valley.toggleAttribute("data-moon", moon);
    valley.toggleAttribute("data-dawn", dawn);
    const skyStyles = {
      "--daylight": daylight.toFixed(3), "--twilight": twilight.toFixed(3),
      "--solar-x": x.toFixed(2) + "%", "--solar-y": y.toFixed(2) + "%",
      "--lunar-x": moonX.toFixed(2) + "%", "--lunar-y": moonY.toFixed(2) + "%",
    };
    for (const [property, value] of Object.entries(skyStyles)) {
      if (valley.style.getPropertyValue(property) !== value) valley.style.setProperty(property, value);
    }
    const skyBirds = valley.querySelector(".garden-birds");
    if (!hidden && !document.hidden && !quietMotion.matches && !html.classList.contains("menos-movimiento") &&
        light !== "noche" && sky !== 2 && now >= nextFlock && skyBirds) {
      const count = 1 + Math.floor(Math.random() * 5);
      const flight = 13 + Math.random() * 8;
      skyBirds.innerHTML = flockMarkup(count, flight, Math.random() < .45, 13 + Math.random() * 10);
      nextFlock = now + (flight + 7 + Math.random() * 11) * 1000;
    }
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
      if (track.level !== target) {
        track.level = target;
        track.audio.volume(target);
      }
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
  const clock = setInterval(sync, 1000);

  function dispose() {
    events.abort();
    observer.disconnect();
    clearInterval(clock);
    for (const track of tracks.values()) track.audio.unload();
    current = null;
  }
  current = {
    panel, dispose,
    update(hasFountain) {
      fountain = hasFountain;
      sync();
    },
  };
  sync();
}
