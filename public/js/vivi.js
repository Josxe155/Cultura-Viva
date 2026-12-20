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
  log.append(line);
  log.scrollTop = log.scrollHeight;
}
export async function iniciar(user, active) {
  const root = document.querySelector("#vivi");
  root.innerHTML = `<p class="eyebrow">CULTURA VIVA · ASISTENTE</p><h2>Hola, soy Vivi 🌿</h2><p>La IA puede equivocarse. Si necesitas atención urgente, busca ayuda humana. <a href="#ayuda">Ver contactos</a></p>
 <p class="estado">Guía local · respuestas preparadas, sin IA en línea</p><div class="charla" role="log"></div><div class="utensilios"></div><div class="entrada"></div>`;
  const log = root.querySelector(".charla"),
    input = root.querySelector(".entrada"),
    state = root.querySelector(".estado");
  message(
    log,
    "Puedo orientarte sobre Cultura Viva o ayudarte a encontrar apoyo. ¿Por dónde empezamos?",
  );
  for (const [q, , a] of guia) {
    const b = document.createElement("button");
    b.textContent = q;
    b.onclick = () => {
      message(log, q, true);
      message(log, a);
    };
    root.querySelector(".utensilios").append(b);
  }
  if (!user) {
    login(input, "Inicia sesión para escribir");
    return;
  }
  input.innerHTML = `<form><label>Tu mensaje<textarea required rows="3" maxlength="900" placeholder="Evita nombres, direcciones y otros datos personales."></textarea></label><label hidden><input type="checkbox"> Quiero usar IA. Acepto que servicios externos de IA procesen los últimos mensajes para responder. Pueden conservar datos según sus políticas. No compartas información personal.</label><div class="utensilios"><button>Enviar</button><button type="button">Borrar conversación</button></div></form>`;
  const field = input.querySelector("textarea"),
    check = input.querySelector("input"),
    [send, clear] = input.querySelectorAll("button");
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
      : "Guía local · respuestas preparadas";
    log.replaceChildren();
    field.value = "";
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
      ? "Guía local · respuestas preparadas, sin IA en línea"
      : check.checked
        ? "Vivi · IA en línea"
        : "Vivi está disponible. Activa la IA para conversar o usa la guía local.";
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
      state.textContent = "Vivi · IA en línea";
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
