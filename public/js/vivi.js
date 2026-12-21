import { lectorVivi } from "./voz.js";
import { iniciarAudio, sonar } from "./efectos.js";
import { app } from "/js/firebase-client.js?v=menu-editor1";
import {
  getDatabase,
  ref,
  get,
  set,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { consulta, educativo } from "./vivi-ia.js";
import { login } from "./comunidad.js";
const url = "https://cultura-viva-2026-default-rtdb.firebaseio.com";
const help =
  "Gracias por contarlo. Si estás en peligro o piensas hacerte daño, aléjate de lo que pueda lastimarte y busca ahora a un adulto de confianza que pueda acompañarte. Si hay peligro inmediato en Ecuador, llama al 911. ¿Hay alguien contigo a quien puedas pedir ayuda ahora?";
const crisis =
  /suicid|matarme|me quiero morir|morirme|autolesi|hacerme da[ñn]o|cortarme|no quiero vivir|acabar con mi vida|quitarme la vida|me golpea|me abusa/i;
const prompts = [
  "¿Cómo gano puntos?",
  "¿Cómo funciona la racha?",
  "¿Dónde está mi perfil?",
  "Quiero hablar con alguien",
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
  author.className = "autor-chat";
  author.textContent = mine ? "Tú" : "Vivi";
  line.prepend(author);
  log.append(line);
  log.scrollTop = log.scrollHeight;
}
function emotion(text) {
  if (/triste|llor|pérdida|duelo|deprim|lo siento|😢|💔/i.test(text))
    return "triste";
  if (/miedo|temor|asust|pánico|nervios|ansiedad|😨/i.test(text))
    return "miedo";
  if (
    /feliz|alegr|logré|genial|excelente|felicidades|gracias|😊|🎉/i.test(text)
  )
    return "feliz";
  if (/[¿?]|curios|explica|aprender/i.test(text)) return "curiosa";
  return "calma";
}

export async function iniciar(user, active) {
  const root = document.querySelector("#vivi");
  root.innerHTML = `
    <div class="chat-top">
      <div class="rostro" aria-hidden="true" data-mood="calma">
        <img class="avatar-vivi" src="/assets/vivi.svg" alt="">
        <svg viewBox="0 0 96 96" fill="none" stroke="#aaffef" stroke-width="6" stroke-linecap="round">
          <rect x="21" y="41" width="54" height="29" rx="13" fill="#092f42" stroke="none"/>
          <path class="feliz" d="M26 54q6-13 12 0m20 0q6-13 12 0M41 59q7 11 14 0"/>
          <path class="triste" d="M27 52l9-4m24 0 9 4M42 64q6-8 12 0"/>
          <g class="miedo"><circle cx="32" cy="51" r="5"/><circle cx="64" cy="51" r="5"/><ellipse cx="48" cy="61" rx="2" ry="3"/></g>
          <path class="curiosa" d="M31 50v6m29-10 9-1m-4 8v4M44 61q5 4 10-2"/>
        </svg><i></i><i></i><i></i>
      </div>
      <div><h1>Vivi</h1><p class="estado" role="status">Asistente de IA</p></div>
      <button type="button" class="altavoz" aria-pressed="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3z"/><path class="mute" d="m16 10 5 5m0-5-5 5"/><path class="sound" d="M16 8q4 4 0 8m3-11q7 7 0 14"/></svg>
      </button>
      <button class="limpiar" type="button" title="Borrar conversación" aria-label="Borrar conversación">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>
      </button>
    </div>
    <div class="charla" role="log" tabindex="0" aria-label="Conversación"></div>
    <div class="chat-base">
      <div class="sugeridas" aria-label="Preguntas rápidas"></div>
      <div class="entrada"></div>
      <small class="voice-status" role="status"></small><small class="chat-note">Vivi puede equivocarse.</small>
    </div>`;
  const log = root.querySelector(".charla"),
    input = root.querySelector(".entrada"),
    clear = root.querySelector(".limpiar"),
    state = root.querySelector(".estado");
  message(
    log,
    "¡Hola! Soy Vivi 🌿 Puedo ayudarte con Cultura Viva o escucharte si necesitas hablar. ¿Qué tienes en mente?",
  );
  const speech = lectorVivi(root,user);
  const suggestions = root.querySelector(".sugeridas");
  if (!user) {
    suggestions.remove();
    clear.onclick = () => {speech.stop(); log.replaceChildren()};
    login(input, "Inicia sesión para escribir");
    return;
  }
  input.innerHTML = `<form>
    <div class="escribir"><textarea aria-label="Tu mensaje" aria-describedby="vivi-restantes" required rows="1" maxlength="900" placeholder="Escribe un mensaje…"></textarea>
      <button type="submit" aria-label="Enviar" title="Enviar"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4l17 8-17 8 3-8zM7 12h14"/></svg><span>Enviar</span></button>
    </div><small id="vivi-restantes" hidden></small>
  </form>`;
  const field = input.querySelector("textarea"),
    avatar = root.querySelector(".rostro"),
    send = input.querySelector("button");
  for (const prompt of prompts) {
    const button = document.createElement("button");
    button.textContent = prompt;
    button.onclick = () => {
      if (send.disabled || field.value.trim()) return;
      field.value = prompt;
      field.oninput();
      field.form.requestSubmit();
    };
    suggestions.append(button);
  }
  const counter = input.querySelector("#vivi-restantes");
  field.oninput = () => {
    const remaining = field.maxLength - field.value.length;
    counter.hidden = remaining > 100;
    counter.textContent = remaining === 1 ? "Queda 1 carácter" : "Quedan " + remaining + " caracteres";
    field.style.height = "auto";
    field.style.height = Math.min(field.scrollHeight, 100) + "px";
  };
  field.onkeydown = (e) => {
    if (
      e.key === "Enter" &&
      !e.shiftKey &&
      !e.isComposing &&
      matchMedia("(pointer:fine)").matches
    ) {
      e.preventDefault();
      if (!send.disabled) field.form.requestSubmit();
    }
  };
  const db = getDatabase(app, url);
  const memoryKey = "cv:vivi:" + user.uid;
  let history = [],
    pending;
  const remember = () => {
    try {
      if (history.length)
        localStorage.setItem(memoryKey, JSON.stringify(history));
      else localStorage.removeItem(memoryKey);
    } catch {
      root.querySelector(".chat-note").textContent =
        "Vivi puede equivocarse. No se pudo guardar el chat.";
    }
  };
  try {
    const saved = JSON.parse(localStorage.getItem(memoryKey));
    if (
      Array.isArray(saved) &&
      saved.length &&
      saved.length <= 40 &&
      saved.length % 2 === 0 &&
      saved.every(
        (m, i) =>
          m?.role === (i % 2 ? "assistant" : "user") &&
          typeof m.content === "string" &&
          m.content.length <= 1800,
      )
    ) {
      history = saved;
      log.replaceChildren();
      for (const m of history) message(log, m.content, m.role === "user");
      avatar.dataset.mood = emotion(history.at(-1).content);
    }
  } catch {}

  const reset = () => {
    speech.stop();
    pending?.abort();
    pending = null;
    history = [];
    log.replaceChildren();
    field.value = "";
    field.oninput();
    send.disabled = false;
    state.textContent = "Asistente de IA";
  };
  clear.onclick = () => {
    reset();
    remember();
    avatar.classList.remove("thinking");
    avatar.dataset.mood = "calma";
  };
  const cleanup = new MutationObserver(() => {
    if (state.isConnected && active()) return;
    reset();
    cleanup.disconnect();
  });
  cleanup.observe(root, { childList: true });
  input.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const q = field.value.trim();
    if (!q || !active() || send.disabled) return;
    speech.stop();
    if (crisis.test(q)) {
      field.value = "";
      field.oninput();
      message(log, q, true);
      message(log, help);
      speech.read();
      history = [];
      remember();
      avatar.dataset.mood = "triste";
      return;
    }
    iniciarAudio();
    const controller = new AbortController();
    pending = controller;
    avatar.dataset.mood = emotion(q);
    avatar.classList.add("thinking");
    const current = () => active() && pending === controller;
    const messages = [...history.slice(-16), { role: "user", content: q }];
    send.disabled = true;
    state.textContent = "Vivi está escribiendo…";
    message(log, q, true);
    const mine = log.lastElementChild;
    const typing = document.createElement("p");
    typing.className = "vivi-typing";
    typing.setAttribute("aria-hidden", "true");
    typing.innerHTML = "<span></span><span></span><span></span>";
    log.append(typing);
    log.scrollTop = log.scrollHeight;
    field.value = "";
    field.oninput();
    try {
      let timer;
      const limit = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Sin conexión")), 10000);
      });
      const snapshot = await Promise.race([get(ref(db, "accesoVivi")), limit])
        .finally(() => clearTimeout(timer));
      const keys = snapshot.val();
      if (!current()) return;
      if (!keys || controller.signal.aborted) throw Error();
      const reply = await consulta(messages, keys, controller.signal);
      if (!current()) return;
      if (!reply || controller.signal.aborted) throw Error();
      typing.remove();
      message(log, reply);
      history = [
        ...history.slice(-38),
        { role: "user", content: q },
        { role: "assistant", content: reply },
      ];
      remember();
      avatar.dataset.mood = ["triste", "miedo"].includes(emotion(q))
        ? emotion(q)
        : emotion(reply + " " + q);
      state.textContent = "Asistente de IA";
      if (speech.enabled) speech.read();
      else sonar(avatar.dataset.mood, "vivi");
      if (educativo(messages)) {
        const day = Math.floor((Date.now() - 18000000) / 86400000);
        void set(ref(db, "bonusVivi/" + user.uid + "/" + day), true).catch(
          () => {},
        );
      }
    } catch {
      if (!current()) return;
      if (!field.value) {
        mine.remove();
        field.value = q;
        field.oninput();
      }
      state.textContent = controller.signal.aborted
        ? "Envío cancelado"
        : "Sin respuesta. Vuelve a enviar tu mensaje";
    } finally {
      typing.remove();
      if (current()) {
        avatar.classList.remove("thinking");
        pending = null;
        send.disabled = false;
      }
    }
  };
}
