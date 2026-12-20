import { db } from "/js/firebase-client.js?v=compromisos1";
import { creditsPerExercise, subjects, titleBadge, titles } from "/js/aula-catalogo.mjs?v=compromisos1";
import {
  doc, getDocFromServer, runTransaction, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const emptyProgress = {
  saldo: 0, resueltos: [], rango: 0, titulo: 0, ejercicio: "", respuesta: "",
};
const total = subjects.reduce((count, subject) => count + subject[4].length, 0);
const byId = (id) => document.getElementById(id);

const pauseMs = 12 * 60 * 60 * 1000;
const guestKey = "cv-aula-vidas";
const difficulty = ["Inicial", "Intermedio", "Avanzado"];
const subjectPaths = [
  "M4 7h6M7 4v6m7-3h6M4 16l5 5m0-5-5 5m10-4h6m-6 3h6",
  "M3 18 8 6l5 12m-8-4h6m5-1h5m-5 5h5m-4-9h3",
  "M3 5h7a2 2 0 0 1 2 2v14a3 3 0 0 0-3-3H3zm9 2a2 2 0 0 1 2-2h7v13h-6a3 3 0 0 0-3 3m-6-9h3m6 0h3",
  "M3 20C4 8 8 4 21 3c-1 13-8 17-18 17zm1-1 10-9",
  "M3 21h18M5 18V9h14v9M3 9l9-6 9 6m-12 2v7m6-7v7",
  "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2",
  "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3a15 15 0 0 0 0 18 15 15 0 0 0 0-18Z",
  "M6 3c0 7 12 11 12 18M18 3C18 10 6 14 6 21M7 6h10M9 10h6m-6 4h6m-8 4h10",
  "M9 3h6m-5 0v7L4 19c0 1 1 2 2 2h12c1 0 2-1 2-2l-6-9V3M7 15h10",
  "M13 2 4 14h7l-1 8 10-12h-7z",
  "M12 3C6 3 3 7 3 12s3 8 7 9c3 0 4-1 3-3s1-3 3-3h2c3 0 3-4 2-7-1-3-4-5-8-5ZM7 10h.1M11 7h.1m4 1h.1",
  "M4 19h6l5-6 5 4m-17-3 4-5h6l3-3m-4 3 3 4m2-11h.1",
  "M3 4h18v14H3zm0 11h18m-9 3v3m-4 0h8m-7-11 2-2m5 0 2 2",
  "M12 3v18m-6 0h12M3 7h18M6 7l-3 7h6zm12 0-3 7h6z",
  "M9 18v-3c-4-3-6-5-6-8a6 6 0 0 1 11-3 6 6 0 0 1 5 10v4zM9 22h10m-8-15 3 2-3 3",
  "M3 21h18M5 18v-4m5 4V9m5 9v-6m5 6V5M4 9l5-4 5 2 5-4",
];
function subjectIcon(index) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${subjectPaths[index]}"/></svg>`;
}
function pauseEnd(progress) {
  const stamp = progress.pausaDesde;
  return stamp ? (typeof stamp === "number" ? stamp : stamp.toMillis()) + pauseMs : 0;
}
function remaining(progress) {
  const end = pauseEnd(progress);
  return end && end <= Date.now() ? 3 : progress.vidas ?? 3;
}
function guestProgress() {
  try {
    const data = JSON.parse(localStorage.getItem(guestKey));
    return { ...emptyProgress, vidas: data?.vidas ?? 3, pausaDesde: data?.pausaDesde ?? null };
  } catch {
    return emptyProgress;
  }
}

export async function renderAula(root, user, active) {
  let state = user ? emptyProgress : guestProgress();
  let view = "materias";
  let selected;
  let number = 0;
  let busy = false;
  let message = "";
  let available = false;
  const ref = user?.emailVerified ? doc(db, "progresoAula", user.uid) : null;
  const practice = new Set();

  function controls() {
    return `<div class="aula-controls">
      <button type="button" data-view="materias" aria-pressed="${view === "materias"}">Asignaturas</button>
      <button type="button" data-view="titulos" aria-pressed="${view === "titulos"}">Colección de títulos</button>
    </div>`;
  }
  function render(focus = false) {
    if (!active()) return;
    root.innerHTML = `<div class="aula-summary">
      <div>${titleBadge(state.titulo)}<small>Título activo</small></div>
      <div><strong>${state.saldo}</strong><small>Créditos</small></div>
      <div><strong>${state.resueltos.length} / ${total}</strong><small>Ejercicios acreditados</small></div>
      <div class="aula-lives"><strong>${remaining(state)} / 3</strong><small>Vidas disponibles</small></div>
    </div>
    <p class="aula-note">${ref
      ? (available ? "Cada ejercicio correcto suma 5 créditos la primera vez." : "No pudimos cargar tu progreso. Puedes practicar y recargar la página para reintentar.")
      : "Practica libremente. Inicia sesión con una cuenta de Google verificada para guardar tu progreso y ganar créditos."}</p>
    ${controls()}<p id="aulaPause" role="status"></p><p id="aulaNotice" role="status"></p><div id="aulaView"></div>`;
    byId("aulaNotice").textContent = message;
    const panel = byId("aulaView");
    if (view === "materias") {
      panel.innerHTML = `<h2 tabindex="-1">Elige una asignatura</h2><div class="aula-subjects">
        ${subjects.map(([id, name, , color, questions], index) => {
          const completed = questions.filter(([key]) => state.resueltos.includes(key) || practice.has(key)).length;
          return `<button type="button" data-subject="${id}" style="--accent:${color}">
            <span>${subjectIcon(index)}</span><strong>${name}</strong>
            <small>${completed} de ${questions.length} ejercicios completados</small>
            <progress aria-label="Progreso en ${name}" value="${completed}" max="${questions.length}"></progress>
          </button>`;
        }).join("")}</div>`;
    } else if (view === "titulos") renderTitles(panel);
    else renderQuestion(panel);
    updatePause();
    if (focus) panel.querySelector("h2")?.focus();
  }

  function renderTitles(panel) {
    const groups = [
      ["Títulos básicos", 0, 5], ["Títulos de progreso", 5, 10],
      ["Títulos legendarios", 10, 15], ["Título supremo · RGB", 15, 16],
    ];
    panel.innerHTML = `<h2 tabindex="-1">Colección de títulos</h2>
      <p>Desbloquea los títulos en orden y elige cuál llevar.</p>
      ${groups.map(([label, start, end]) => `<h3 class="aula-tier">${label}</h3>
        <div class="aula-titles">${titles.slice(start, end).map(({ cost }, position) => {
          const index = start + position;
          const owned = index <= state.rango;
          const equipped = state.titulo === index;
          const next = index === state.rango + 1;
          const label = equipped ? "En uso" : owned ? "Usar título" : next ? "Canjear" : "Bloqueado";
          const disabled = !available || equipped || (!owned && (!next || state.saldo < cost));
          return `<article>${titleBadge(index)}
            <p>${owned ? "En tu colección" : cost + " créditos"}</p>
            <button type="button" class="btn" data-title="${index}" ${disabled ? "disabled" : ""}>${label}</button></article>`;
        }).join("")}</div>`).join("")}`;
  }

  function updatePause() {
    const output = byId("aulaPause");
    if (!output) return;
    const left = remaining(state);
    const lives = root.querySelector(".aula-lives strong");
    if (lives) lives.textContent = left + " / 3";
    const minutes = Math.max(0, Math.ceil((pauseEnd(state) - Date.now()) / 60000));
    const notice = left ? "" : `Pausa de práctica. Tus 3 vidas regresan en ${Math.floor(minutes / 60)} h ${minutes % 60} min.`;
    if (output.textContent !== notice) output.textContent = notice;
    const submit = byId("aulaAnswer")?.querySelector("button[type=submit]");
    if (submit && !busy) submit.disabled = !left || submit.dataset.solved === "yes";
  }

  function renderQuestion(panel) {
    const [, name, , color, questions] = selected;
    const [id, prompt, correct, options, explanation] = questions[number];
    const already = state.resueltos.includes(id);
    const order = Array.isArray(options) && Array.isArray(options[0]);
    panel.innerHTML = `<article class="aula-exercise" style="--accent:${color}">
      <p class="aula-subject-label">${name} · ${difficulty[Math.floor(3 * number / questions.length)]} · ${number + 1} de ${questions.length}</p>
      <h2 tabindex="-1">${prompt}</h2>
      ${already ? '<p>Créditos obtenidos. Puedes volver a practicar.</p>' : ""}
      <form id="aulaAnswer">
        <div id="aulaInputs"></div>
        <button type="submit" class="btn">Comprobar respuesta</button>
      </form>
      <p class="aula-feedback" id="aulaFeedback" role="status"></p>
      <div class="aula-nav">
        <button type="button" data-step="-1" ${number === 0 ? "disabled" : ""}>Anterior</button>
        ${number + 1 < questions.length ? '<button type="button" data-step="1">Siguiente</button>' : '<button type="button" data-view="materias">Ver asignaturas</button>'}
      </div>
    </article>`;
    const inputs = byId("aulaInputs");
    if (options === "number") {
      inputs.innerHTML = '<label>Respuesta numérica <input type="text" inputmode="decimal" name="answer" required autocomplete="off" maxlength="12"></label>';
    } else if (order) {
      inputs.innerHTML = options.map((_, index) => `<label>Frase ${index + 1}
        <select name="answer" required><option value="">Elige una frase</option>
        ${options.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select></label>`).join("");
    } else {
      const choices = [correct, ...options];
      const offset = (id.length + number) % choices.length;
      const shuffled = choices.slice(offset).concat(choices.slice(0, offset));
      inputs.innerHTML = `<fieldset><legend>Elige una respuesta</legend>${shuffled.map((value) =>
        `<label><input type="radio" name="answer" required value="${value}"> <span>${value}</span></label>`
      ).join("")}</fieldset>`;
    }
    const form = byId("aulaAnswer");
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (busy || !active() || !remaining(state)) return;
      const feedback = byId("aulaFeedback");
      const responses = new FormData(form).getAll("answer");
      const raw = options === "number" ? responses[0].trim().replace(",", ".") : responses.join("|");
      const answer = options === "number" && /^-?\d+(?:\.\d+)?$/.test(raw) ? String(Number(raw)) : raw;
      if (answer !== correct) {
        const miss = (before, timestamp) => {
          const lives = remaining(before);
          if (!lives) return before;
          return {
            ...before, vidas: lives - 1, pausaDesde: lives === 1 ? timestamp : null,
            ejercicio: id, respuesta: answer,
          };
        };
        let saved = true;
        if (available) saved = await change((before) => miss(before, serverTimestamp()));
        else {
          state = miss(user ? state : guestProgress(), Date.now());
          if (!user) {
            try { localStorage.setItem(guestKey, JSON.stringify({ vidas: state.vidas, pausaDesde: state.pausaDesde })); }
            catch { /* Keep the in-memory practice state. */ }
          }
        }
        if (!active()) return;
        feedback.className = "aula-feedback aula-try";
        feedback.textContent = saved
          ? "Todavía no. Revisa tu respuesta. Vidas restantes: " + remaining(state) + "."
          : "No se pudo registrar el intento. Comprueba tu conexión.";
        updatePause();
        return;
      }
      const button = form.querySelector("button[type=submit]");
      button.disabled = true;
      button.dataset.solved = "yes";
      feedback.className = "aula-feedback aula-correct";
      feedback.textContent = "¡Correcto! " + explanation;
      practice.add(id);
      if (available && !already) {
        const saved = await change((before) => before.resueltos.includes(id) || !remaining(before) ? before : ({
          ...before, saldo: before.saldo + creditsPerExercise,
          resueltos: [...before.resueltos, id], ejercicio: id, respuesta: answer,
        }));
        if (!active()) return;
        const credited = saved && state.resueltos.includes(id);
        feedback.textContent += credited
          ? ` Saldo actualizado: ${state.saldo} créditos.`
          : " No pudimos guardar los créditos. Pulsa Comprobar respuesta para reintentar.";
        button.dataset.solved = credited ? "yes" : "no";
        updatePause();
      }
    };
  }
  async function change(apply) {
    if (!available || busy || !active()) return false;
    busy = true;
    try {
      const result = await runTransaction(db, async (transaction) => {
        const current = (await transaction.get(ref)).data();
        if (!current) throw new Error("Progreso no inicializado");
        const next = apply(current);
        if (next !== current) transaction.set(ref, next);
        return next;
      });
      if (!active()) return false;
      state = result;
      if (state.vidas === 0 && state.pausaDesde && !state.pausaDesde.toMillis) {
        state = { ...state, pausaDesde: Date.now() };
      }
      root.querySelector(".aula-summary div:nth-child(2) strong").textContent = state.saldo;
      root.querySelector(".aula-summary div:nth-child(3) strong").textContent = `${state.resueltos.length} / ${total}`;
      return true;
    } catch {
      return false;
    } finally {
      busy = false;
    }
  }

  if (ref) {
    root.textContent = "Cargando tu progreso…";
    try {
      const data = (await getDocFromServer(ref)).data();
      state = data ?? await runTransaction(db, async (transaction) => {
        const existing = (await transaction.get(ref)).data();
        if (!existing) transaction.set(ref, emptyProgress);
        return existing ?? emptyProgress;
      });
      available = true;
    } catch {
      available = false;
    }
  }
  if (!active()) return;
  root.onclick = async (event) => {
    if (busy || !active()) return;
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    const data = button.dataset;
    message = "";
    if ("view" in data) view = data.view;
    else if ("step" in data) number += Number(data.step);
    else if ("subject" in data) {
      selected = subjects.find(([id]) => id === data.subject);
      number = 0;
      view = "ejercicio";
    } else if ("title" in data) {
      const index = Number(data.title);
      button.disabled = true;
      const saved = await change((before) => {
        if (index <= before.rango) return { ...before, titulo: index };
        if (index !== before.rango + 1 || before.saldo < titles[index].cost) return before;
        return { ...before, saldo: before.saldo - titles[index].cost, rango: index, titulo: index };
      });
      message = saved && state.titulo === index
        ? `Ahora llevas el título ${titles[index].name}.`
        : "No se pudo activar el título. Comprueba tu saldo y vuelve a intentarlo.";
    } else return;
    render(true);
  };
  render();
  const clock = setInterval(() => {
    if (active()) updatePause();
    else clearInterval(clock);
  }, 1000);
}
