import { schoolCourses } from "/js/cursos-escolares.mjs?v=cursos1";
import { difficulty, nextRound, roundLevel, shuffle } from "/js/aula-rondas.mjs?v=cursos1";
import { db } from "/js/firebase-client.js?v=menu-editor1";
import { creditsPerExercise, questionsForCourse, subjects, titleBadge, titles } from "/js/aula-catalogo.mjs?v=cursos1";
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

export async function renderAula(root, user, active, registeredCourse) {
  if (registeredCourse === null) {
    root.textContent = "El Aula de práctica ofrece actividades desde octavo hasta tercero de bachillerato.";
    return;
  }
  let state = user ? emptyProgress : guestProgress();
  let view = "materias";
  let selected;
  let round = [];
  let reviewRound = false;
  let number = 0;
  let busy = false;
  let message = "";
  let available = false;
  const ref = user?.emailVerified ? doc(db, "progresoAula", user.uid) : null;
  const memoryKey = "cv-aula-rondas:" + (user?.uid || "visitante");
  function loadMemory() {
    try {
      const saved = JSON.parse(localStorage.getItem(memoryKey));
      if (saved && Array.isArray(saved.practiced) && saved.history) return saved;
    } catch {
      // Practice still works with browser storage disabled.
    }
    return { history: {}, practiced: [] };
  }

  const memory = loadMemory();
  const fixedCourse = schoolCourses.find(({ name }) => name === registeredCourse);
  let course = fixedCourse || schoolCourses.find(({ id }) => id === memory.course) || schoolCourses[0];
  const practice = new Set(memory.practiced);
  function saveMemory() {
    try {
      localStorage.setItem(memoryKey, JSON.stringify(memory));
    } catch {
      // Keep the current round available in memory.
    }
  }
  const completedExercises = () => new Set(available ? state.resueltos : practice);

  function startRound() {
    const [id] = selected;
    const questions = questionsForCourse(selected, course.id);
    const historyKey = course.id + ":" + id;
    const recent = memory.history[historyKey] ?? memory.history[id];
    const { round: next, history, review } = nextRound(questions, completedExercises(), Array.isArray(recent) ? recent : []);
    reviewRound = review;
    round = next.map((question) => {
      const [key, prompt, answer, options, reason, level] = question;
      const isChoice = Array.isArray(options) && !Array.isArray(options[0]);
      return {
        key, prompt, answer, options: isChoice ? shuffle([answer, ...options]) : options,
        reason, level, format: isChoice ? "choice" : options === "number" ? "number" : "order",
      };
    });
    memory.history[historyKey] = history;
    saveMemory();
    number = 0;
    view = "ejercicio";
  }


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
    <div class="aula-course">
      ${fixedCourse ? `<span>Curso</span><strong>${course.name}</strong>` : `<label for="aulaCourse">Curso de práctica</label>
      <select id="aulaCourse">${schoolCourses.map(({ id, name }) =>
        `<option value="${id}" ${id === course.id ? "selected" : ""}>${name}</option>`).join("")}</select>`}
    </div>
    ${controls()}<p id="aulaPause" role="status"></p><p id="aulaNotice" role="status"></p><div id="aulaView"></div>`;
    byId("aulaNotice").textContent = message;
    const panel = byId("aulaView");
    if (view === "materias") {
      const completedIds = completedExercises();
      panel.innerHTML = `<h2 tabindex="-1">Elige una asignatura</h2>
        <p>Practica en rondas de hasta tres ejercicios. Al acertar tres ejercicios distintos de un nivel, pasas al siguiente.</p>
        <div class="aula-subjects">
        ${subjects.map((subject, index) => {
          const [id, name, , color] = subject;
          const questions = questionsForCourse(subject, course.id);
          const completed = questions.filter(([key]) => completedIds.has(key)).length;
          return `<button type="button" data-subject="${id}" style="--accent:${color}">
            <span>${subjectIcon(index)}</span><strong>${name}</strong>
            <small>${difficulty[roundLevel(questions, completedIds)]} · ${completed} de ${questions.length} completados</small>
            ${id === "matematicas" ? `<small>${course.math}</small>` : ""}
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
    const [, name, , color] = selected;
    const { key: id, prompt, answer: correct, options, reason: explanation, level, format } = round[number];
    const already = state.resueltos.includes(id);
    panel.innerHTML = `<article class="aula-exercise" data-exercise="${id}" style="--accent:${color}">
      <p class="aula-subject-label">${name} · ${course.name} · ${difficulty[level]}${reviewRound ? " · Repaso" : ""} · Ejercicio ${number + 1} de ${round.length}</p>
      <h2 tabindex="-1">${prompt}</h2>
      ${already ? '<p>Créditos obtenidos. Puedes volver a practicar.</p>' : ""}
      <form id="aulaAnswer">
        <div id="aulaInputs"></div>
        <button type="submit" class="btn">Comprobar respuesta</button>
      </form>
      <p class="aula-feedback" id="aulaFeedback" role="status"></p>
      <div class="aula-nav">
        <button type="button" data-step="-1" ${number === 0 ? "disabled" : ""}>Anterior</button>
        ${number + 1 < round.length ? '<button type="button" data-step="1">Siguiente</button>' : ""}
        <button type="button" data-new-round>Nueva ronda</button>
      </div>
    </article>`;
    const inputs = byId("aulaInputs");
    if (format === "number") {
      inputs.innerHTML = '<label>Respuesta numérica <input type="text" inputmode="decimal" name="answer" required autocomplete="off" maxlength="12"></label>';
    } else if (format === "order") {
      inputs.innerHTML = options.map((_, index) => `<label>Frase ${index + 1}
        <select name="answer" required><option value="">Elige una frase</option>
        ${options.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select></label>`).join("");
    } else {
      inputs.innerHTML = `<fieldset><legend>Elige una respuesta</legend>${options.map((value) =>
        `<label><input type="radio" name="answer" required value="${value}"> <span>${value}</span></label>`
      ).join("")}</fieldset>`;
    }
    const form = byId("aulaAnswer");
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (busy || !active() || !remaining(state)) return;
      const feedback = byId("aulaFeedback");
      const responses = new FormData(form).getAll("answer");
      const raw = format === "number" ? responses[0].trim().replace(",", ".") : responses.join("|");
      const answer = format === "number" && /^-?\d+(?:\.\d+)?$/.test(raw) ? String(Number(raw)) : raw;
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
      if (!available && !practice.has(id)) {
        practice.add(id);
        memory.practiced = [...practice];
        saveMemory();
      }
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
  root.onchange = (event) => {
    if (!active() || fixedCourse || event.target.id !== "aulaCourse") return;
    if (busy) {
      event.target.value = course.id;
      return;
    }
    const selectedCourse = schoolCourses.find(({ id }) => id === event.target.value);
    if (!selectedCourse || selectedCourse === course) return;
    course = selectedCourse;
    memory.course = course.id;
    saveMemory();
    message = "";
    view = "materias";
    render();
    byId("aulaCourse")?.focus();
  };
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
      startRound();
    } else if ("newRound" in data) {
      startRound();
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
