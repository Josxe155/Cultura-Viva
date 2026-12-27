// Una sola pista por jardín, aunque se redibujen las parcelas.
let current;

export function ambiente(panel, sky) {
  if (!panel.isConnected) return;
  const file = sky === 1 ? "suave" : sky === 2 ? "fuerte" : null;
  if (current?.panel === panel && current.file === file) return;
  current?.dispose();
  if (!file || !window.Howl) return;

  const html = document.documentElement;
  let rain;
  let hidden = false;
  const events = new AbortController();
  const options = { signal: events.signal };
  function sync() {
    if (events.signal.aborted) return;
    if (!panel.isConnected) return dispose();
    const volume = Number(html.dataset.volumen ?? 100) / 100 * (sky === 1 ? 0.38 : 0.72);
    if (hidden || document.hidden || html.classList.contains("sin-jardin") || !volume) {
      rain?.pause();
      return;
    }
    if (!rain) {
      rain = new window.Howl({
        src: ["/assets/lluvia/" + file + ".mp3"],
        loop: true,
        volume,
        onload: sync,
        onplayerror() {
          rain?.once("unlock", sync);
        },
      });
    }
    rain.volume(volume);
    if (rain.state() === "loaded" && !rain.playing()) rain.play();
  }

  const observer = new MutationObserver(sync);
  observer.observe(html, { attributes: true, attributeFilter: ["class", "data-volumen"] });
  observer.observe(panel.parentElement, { childList: true });
  document.addEventListener("visibilitychange", sync, options);
  window.addEventListener("pagehide", () => { hidden = true; sync(); }, options);
  window.addEventListener("pageshow", () => { hidden = false; sync(); }, options);
  function dispose() {
    events.abort();
    observer.disconnect();
    rain?.unload();
    current = null;
  }
  current = { panel, file, dispose };
  sync();
}
