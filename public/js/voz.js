// Solo se sintetiza el texto visible de Vivi, nunca el de la persona.
import {guardar,observar} from "./viva-db.js";
export function lectorVivi(root,user) {
  const uid=user?.uid || "invitado";
  const preference = "cv-voz-activa:"+uid;
  function remember(value){
    try {localStorage.setItem(preference,value?"1":"0");} catch {}
  }
  const button = root.querySelector(".altavoz");
  const note = root.querySelector(".voice-status");
  const log = root.querySelector(".charla");
  let audio,
    worker,
    source,
    generation = 0,
    timer,
    enabled = false;

  try {enabled = localStorage.getItem(preference)==="1";} catch {}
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
    if (!enabled) return;
    off();
    enabled=true;
    display();
    note.textContent = "No se pudo reproducir esta respuesta. Se volverá a intentar con la siguiente.";
  }
  function read() {
    if (!enabled) return;
    if (!audio) {
      try {audio=new AudioContext();} catch {fail();return;}
    }
    if (audio.state==="suspended") void audio.resume().catch(fail);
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
    // Recupera el ritmo de Ágil y la entonación según la expresión de Vivi.
    const mood = root.querySelector(".rostro").dataset.mood;
    const rate = 1.15 * ({ feliz: 1.06, triste: 0.94, curiosa: 1.03 }[mood] || 1);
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
    const next = !enabled;
    remember(next);
    if(user) void guardar(user,"preferencias/altavoz",next).catch(()=>{
      note.textContent="La preferencia quedó solo en este dispositivo.";
    });
    if (!next) {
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
  const unsubscribe=user && observar(user,"preferencias/altavoz",value=>{
    if(typeof value!=="boolean" || !button.isConnected)return;
    remember(value);
    if(enabled===value)return;
    if(!value)off();
    else { enabled=true;display(); }
  },()=>{});
  const release=()=>{const value=enabled;off();enabled=value;display();};
  function unlock(){
    if(!enabled || audio || !button.isConnected) return;
    try {audio=new AudioContext();void audio.resume().catch(fail);}catch{fail();}
  }
  root.addEventListener("pointerdown",unlock);
  root.addEventListener("keydown",unlock);
  window.addEventListener("pagehide", release);
  const observer = new MutationObserver(() => {
    if (button.isConnected) return;
    off();
    unsubscribe?.();
    window.removeEventListener("pagehide", release);
    root.removeEventListener("pointerdown",unlock);
    root.removeEventListener("keydown",unlock);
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
