// Solo se sintetiza el texto visible de Vivi, nunca el de la persona.
export function lectorVivi(root) {
  const button = root.querySelector(".altavoz");
  const note = root.querySelector(".voice-status");
  const log = root.querySelector(".charla");
  let audio,
    worker,
    source,
    generation = 0,
    timer,
    enabled = false;

  function display() {
    button.setAttribute("aria-pressed", String(enabled));
    button.title = enabled
      ? "Desactivar lectura en voz alta"
      : "Activar lectura en voz alta";
    button.setAttribute("aria-label", button.title);
  }
  function stop(dispose = false) {
    generation++;
    // Conserva el motor entre respuestas, salvo si hay síntesis en curso.
    if (timer || dispose) {
      worker?.terminate();
      worker = null;
    }
    clearTimeout(timer);
    timer = null;
    if (source) {
      source.onended = null;
      source.stop();
      source.disconnect();
      source = null;
    }
    button.classList.remove("speaking");
  }
  function off() {
    enabled = false;
    stop(true);
    display();
    note.textContent = "";
    if (audio) void audio.close().catch(() => {});
    audio = null;
  }
  function fail() {
    off();
    note.textContent =
      "No se pudo reproducir la voz. Pulsa el altavoz para reintentar.";
  }
  function read() {
    if (!enabled) return;
    const line = log.querySelectorAll("p:not(.propio):not(.vivi-typing)");
    const last = line[line.length - 1];
    if (!last) return;
    const text = Array.from(last.childNodes)
      .slice(1)
      .map((n) => n.textContent)
      .join("")
      .replace(/[<>]/g, " ")
      .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, " ")
      .replace(/\bIA\b/g, "inteligencia artificial")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) return;
    stop();
    const id = generation;
    const chunks = text.match(
      /.{1,210}(?:[.!?]\s+|$)|.{1,210}(?:\s+|$)|.{1,210}/gu,
    );
    if (!chunks) return;
    const mood = root.querySelector(".rostro").dataset.mood;
    let speed = 1;
    try {
      speed = Number(localStorage.getItem("cv-voz-ritmo")) || 1;
    } catch {}
    const rate =
      Math.min(1.25, Math.max(0.8, speed)) *
      ({ feliz: 1.06, triste: 0.94, curiosa: 1.03 }[mood] || 1);
    button.classList.add("speaking");
    const next = () => {
      if (id !== generation) return;
      if (!chunks.length) {
        stop();
        return;
      }
      timer = setTimeout(fail, 15000);
      worker.postMessage(chunks.shift().trim());
    };
    try {
      worker ??= new Worker("/js/voz-worker.js", { type: "module" });
      worker.onerror = () => {
        if (id === generation) fail();
      };
      worker.onmessage = ({ data }) => {
        if (id !== generation) return;
        clearTimeout(timer);
        timer = null;
        if (!data?.length) {
          fail();
          return;
        }
        try {
          const pcm = audio.createBuffer(1, data.length, 16000);
          pcm.copyToChannel(data, 0);
          source = audio.createBufferSource();
          source.buffer = pcm;
          source.playbackRate.value = rate;
          source.connect(audio.destination);
          source.onended = next;
          source.start();
        } catch {
          fail();
        }
      };
      next();
    } catch {
      fail();
    }
  }
  button.onclick = async () => {
    if (enabled) {
      off();
      return;
    }
    enabled = true;
    display();
    note.textContent = "";
    try {
      audio = new AudioContext();
      const context = audio;
      await context.resume();
      if (context === audio && enabled) read();
    } catch {
      fail();
    }
  };
  display();
  window.addEventListener("pagehide", off);
  const observer = new MutationObserver(() => {
    if (button.isConnected) return;
    off();
    window.removeEventListener("pagehide", off);
    observer.disconnect();
  });
  observer.observe(root, { childList: true });
  return {
    read,
    stop,
    get enabled() {
      return enabled;
    },
  };
}
