import { app } from "/js/firebase-client.js?v=menu-editor1";
import {
  getDatabase,
  ref,
  get,
  set,
  onValue,
  onDisconnect,
  remove,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { login } from "./comunidad.js";
const url = "https://cultura-viva-2026-default-rtdb.firebaseio.com";
const help =
  "Gracias por contarlo. Si estás en peligro o piensas hacerte daño, aléjate de lo que pueda lastimarte y busca ahora a un adulto de confianza que pueda acompañarte. Si hay peligro inmediato en Ecuador, llama al 911. ¿Hay alguien contigo a quien puedas pedir ayuda ahora?";
const crisis =
  /suicid|matarme|me quiero morir|morirme|autolesi|hacerme da[ñn]o|cortarme|no quiero vivir|acabar con mi vida|quitarme la vida|me golpea|me abusa/i;
const guia = [
  [
    "¿Cómo gano puntos?",
    /puntos|jard[ií]n|aula|ejercicio/i,
    "En el Aula ganas **5 Puntos Viva** por cada ejercicio nuevo que aciertes. Con 15 puedes desbloquear el jardín y con otros 5 comprar la azada. 🌱",
  ],
  [
    "¿Cómo funciona la racha?",
    /racha|recuper/i,
    "Practica cada día. Resolver bien una actividad cuenta incluso si es un repaso. Si ayer te faltó practicar, revisa tus recuperaciones en el perfil.",
  ],
  [
    "¿Dónde está mi perfil?",
    /perfil|curso|edad|configuraci/i,
    "Pulsa tu foto en la parte superior para abrir el perfil. Allí puedes ver tu progreso y confirmar tu edad y curso una sola vez.",
  ],
  [
    "Quiero hablar con alguien",
    /hablar|ayuda|triste|ansiedad|solo|sola|miedo|mal|cuerpo/i,
    "💚 Mereces que te escuchen. Si te cuesta empezar, prueba a escribirle a alguien de confianza «¿Tienes un momento? Hoy necesito compañía». También tienes contactos de apoyo arriba.",
  ],
];
function message(log, str, mine = false) {
  const line = document.createElement("p");
  if (mine) {
    line.className = "propio";
    line.textContent = str;
  } else {
    const clean = str
      .replace(/```[\s\S]*?(?:```|$)/g, "")
      .replace(/<[^>]*>/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/^[#>*-]+\s+/gm, "")
      .trim();
    for (const part of clean.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)) {
      const tag = part.startsWith("**")
        ? "strong"
        : part.startsWith("*")
          ? "em"
          : "span";
      const node = document.createElement(tag);
      node.textContent = part.replace(/[*_`#~]/g, "");
      line.append(node);
    }
    if (!line.textContent.trim())
      line.textContent = "¿Podrías formular la pregunta de otra manera?";
  }
  const author = document.createElement("b");
  author.className="autor-chat";
  author.textContent=mine?"Tú":"Vivi";
  line.prepend(author);
  log.append(line);
  log.scrollTop = log.scrollHeight;
}
export async function iniciar(user, active) {
  const root = document.querySelector("#vivi");
  root.innerHTML = `
    <div class="chat-top">
      <svg class="avatar-vivi" viewBox="0 0 56 56" aria-hidden="true">
        <circle cx="28" cy="28" r="28" fill="#a5f1e3"/>
        <path d="M28 23Q29 8 43 9Q41 20 28 21Q15 21 14 12Q24 10 28 23" fill="#087650"/>
        <path d="M12 34Q12 20 28 20T44 34Q44 46 28 46Q24 46 21 45L14 48L15 41Q12 38 12 34" fill="#fff"/>
        <path d="M22 31v2m12-2v2m-9 4q3 4 6 0" stroke="#104638" stroke-width="2.7" stroke-linecap="round" fill="none"/>
      </svg>
      <div><h1>Vivi</h1><p class="estado" role="status">Guía de Cultura Viva</p></div>
      <a href="/bienestar#ayuda" class="chat-help">Ayuda</a>
      <button class="limpiar" type="button" title="Borrar conversación" aria-label="Borrar conversación">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>
      </button>
    </div>
    <div class="charla" role="log" tabindex="0" aria-label="Conversación"></div>
    <div class="chat-base">
      <div class="sugeridas" aria-label="Preguntas rápidas"></div>
      <div class="entrada"></div>
      <small>Vivi puede equivocarse. Evita compartir datos personales.</small>
    </div>`;
  const log = root.querySelector(".charla"),
    input = root.querySelector(".entrada"),
    clear = root.querySelector(".limpiar"),
    state = root.querySelector(".estado");
  message(log,"¡Hola! Soy Vivi 🌿 Puedo ayudarte con Cultura Viva o escucharte si necesitas hablar. ¿Qué tienes en mente?");
  for (const [q, , a] of guia) {
    const b = document.createElement("button");
    b.textContent = q;
    b.onclick = () => {
      message(log, q, true);
      message(log, a);
    };
    root.querySelector(".sugeridas").append(b);
  }
  if (!user) {
    state.textContent="Guía · Preguntas rápidas";
    clear.onclick=()=>log.replaceChildren();
    login(input, "Inicia sesión para escribir");
    return;
  }
  input.innerHTML = `<form>
    <label hidden><input type="checkbox"> Usar IA. Acepto que servicios externos procesen mis últimos mensajes y puedan conservarlos según sus políticas.</label>
    <div class="escribir"><textarea aria-label="Tu mensaje" required rows="1" maxlength="900" placeholder="Escribe un mensaje…"></textarea>
      <button type="submit" aria-label="Enviar" title="Enviar"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4l17 8-17 8 3-8zM7 12h14"/></svg><span>Enviar</span></button>
    </div>
  </form>`;
  const field = input.querySelector("textarea"),
    check = input.querySelector("input"),
    send = input.querySelector("button");
  field.oninput=()=>{
    field.style.height="auto";
    field.style.height=Math.min(field.scrollHeight,100)+"px";
  };
  field.onkeydown=e=>{
    if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&matchMedia("(pointer:fine)").matches){
      e.preventDefault();
      if(!send.disabled)field.form.requestSubmit();
    }
  };
  const db = getDatabase(app, url),
    channel = ref(db, "consultasVivi/" + user.uid);
  let history = [],
    epoch = 0,
    stop;
  clear.onclick = () => {
    epoch++;
    stop?.();
    history = [];
    state.textContent = check.checked
      ? "Vivi · IA"
      : "Guía local";
    log.replaceChildren();
    field.value = "";
    field.style.height="auto";
    send.disabled = false;
  };
  const availability = ref(db, "estadoVivi");
  const connected = async () => {
    try {
      const time = (await get(availability)).val();
      return time && Math.abs(Date.now() - time) < 90000;
    } catch {
      return false;
    }
  };
  let lastHeartbeat = 0;
  const showAvailability = () => {
    if (!active() || !state.isConnected || send.disabled) return;
    const online = Math.abs(Date.now() - lastHeartbeat) < 90000;
    check.parentElement.hidden = !online;
    if (!online) check.checked = false;
    state.textContent = !online
      ? "Guía local · IA sin conexión"
      : check.checked
        ? "IA en línea"
        : "Guía local · IA disponible";
  };
  check.onchange = showAvailability;
  let timeout;
  const unsubscribe = onValue(
    availability,
    (snap) => {
      if (!active() || !root.isConnected || !state.isConnected) return;
      lastHeartbeat = Number(snap.val()) || 0;
      showAvailability();
      clearTimeout(timeout);
      timeout = setTimeout(showAvailability, 91000);
    },
    () => {
      lastHeartbeat = 0;
      showAvailability();
    },
  );
  const cleanup = new MutationObserver(() => {
    if (state.isConnected && active()) return;
    epoch++;
    stop?.();
    unsubscribe();
    clearTimeout(timeout);
    cleanup.disconnect();
  });
  cleanup.observe(root, { childList: true });
  input.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const q = field.value.trim();
    if (!q || !active() || send.disabled) return;
    field.value = "";
    field.style.height="auto";
    message(log, q, true);
    if (crisis.test(q)) {
      message(log, help);
      history = [];
      return;
    }
    if (!check.checked) {
      message(
        log,
        guia.find(([, re]) => re.test(q))?.[2] ||
          "Estoy en modo guía. Puedes usar las preguntas de arriba o acudir a una persona de confianza si necesitas hablar.",
      );
      return;
    }
    const current = ++epoch;
    let cancel;
    send.disabled = true;
    state.textContent = "Vivi está escribiendo…";
    try {
      if (!(await connected()) || current !== epoch || !active()) throw Error();
      const id = crypto.randomUUID(),
        messages = [...history.slice(-6), { role: "user", content: q }];
      await onDisconnect(channel).remove();
      if (current !== epoch || !active()) return;
      await set(channel, {
        id,
        fecha: serverTimestamp(),
        consulta: JSON.stringify(messages),
      });
      const reply = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error()), 35000);
        const unsub = onValue(
          channel,
          (s) => {
            const v = s.val();
            if (v?.id === id && v.respuesta) resolve(v.respuesta);
          },
          reject,
        );
        stop = cancel = () => {
          unsub();
          clearTimeout(timer);
          reject(Error());
        };
      });
      if (current !== epoch || !active()) return;
      message(log, reply);
      history = [...messages, { role: "assistant", content: reply }];
      state.textContent = "IA en línea";
    } catch {
      if (current === epoch && active()) {
        message(
          log,
          "No pude conectarme. Puedes usar la guía o consultar los contactos de ayuda.",
        );
        state.textContent = "IA sin conexión";
      }
    } finally {
      cancel?.();
      if (stop === cancel) stop = null;
      void remove(channel).catch(() => {});
      if (current === epoch) send.disabled = false;
    }
  };
}
