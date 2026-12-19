import { db } from "/js/firebase-client.js?v=aula1";
import { creditsPerExercise, subjects, titleBadge, titles } from "/js/aula-catalogo.mjs?v=aula1";
import {
  doc, getDocFromServer, runTransaction,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const emptyProgress = {
  saldo: 0, resueltos: [], rango: 0, titulo: 0, ejercicio: "", respuesta: "",
};
const total = subjects.reduce((count, subject) => count + subject[4].length, 0);
const byId = (id) => document.getElementById(id);

export async function renderAula(root, user, active) {
  let state = emptyProgress;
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
    </div>
    <p class="aula-note">${ref
      ? (available ? "Cada ejercicio correcto suma 5 créditos la primera vez." : "No pudimos cargar tu progreso. Puedes practicar y recargar la página para reintentar.")
      : "Practica libremente. Inicia sesión con una cuenta de Google verificada para guardar tu progreso y ganar créditos."}</p>
    ${controls()}<p id="aulaNotice" role="status"></p><div id="aulaView"></div>`;
    byId("aulaNotice").textContent = message;
    const panel = byId("aulaView");
    if (view === "materias") {
      panel.innerHTML = `<h2 tabindex="-1">Elige una asignatura</h2><div class="aula-subjects">
        ${subjects.map(([id, name, symbol, color, questions]) => {
          const completed = questions.filter(([key]) => state.resueltos.includes(key) || practice.has(key)).length;
          return `<button type="button" data-subject="${id}" style="--accent:${color}">
            <span aria-hidden="true">${symbol}</span><strong>${name}</strong>
            <small>${completed} de ${questions.length} ejercicios completados</small>
            <progress aria-label="Progreso en ${name}" value="${completed}" max="${questions.length}"></progress>
          </button>`;
        }).join("")}</div>`;
    } else if (view === "titulos") renderTitles(panel);
    else renderQuestion(panel);
    if (focus) panel.querySelector("h2")?.focus();
  }

  function renderTitles(panel) {
    panel.innerHTML = `<h2 tabindex="-1">Colección de títulos</h2>
      <p>Desbloquea los títulos en orden y elige cuál llevar.</p>
      <div class="aula-titles">${titles.map(({ cost }, index) => {
        const owned = index <= state.rango;
        const equipped = state.titulo === index;
        const next = index === state.rango + 1;
        const label = equipped ? "En uso" : owned ? "Usar título" : next ? "Canjear" : "Bloqueado";
        const disabled = !available || equipped || (!owned && (!next || state.saldo < cost));
        return `<article>${titleBadge(index)}
          <p>${owned ? "En tu colección" : cost + " créditos"}</p>
          <button type="button" class="btn" data-title="${index}" ${disabled ? "disabled" : ""}>${label}</button></article>`;
      }).join("")}</div>`;
  }

  function renderQuestion(panel) {
    const [, name, symbol, color, questions] = selected;
    const [id, prompt, correct, options, explanation] = questions[number];
    const already = state.resueltos.includes(id);
    const order = Array.isArray(options) && Array.isArray(options[0]);
    panel.innerHTML = `<article class="aula-exercise" style="--accent:${color}">
      <p class="aula-subject-label">${symbol} ${name} · Ejercicio ${number + 1} de ${questions.length}</p>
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
      if (busy || !active()) return;
      const feedback = byId("aulaFeedback");
      const responses = new FormData(form).getAll("answer");
      const raw = responses.join("|").trim().replace(",", ".");
      const answer = options === "number" && /^-?\d+(?:\.\d+)?$/.test(raw) ? String(Number(raw)) : raw;
      if (answer !== correct) {
        feedback.className = "aula-feedback aula-try";
        feedback.textContent = "Todavía no. Revisa tu respuesta y vuelve a intentarlo.";
        return;
      }
      const button = form.querySelector("button[type=submit]");
      button.disabled = true;
      feedback.className = "aula-feedback aula-correct";
      feedback.textContent = "¡Correcto! " + explanation;
      practice.add(id);
      if (available && !already) {
        const saved = await change((before) => before.resueltos.includes(id) ? before : ({
          ...before, saldo: before.saldo + creditsPerExercise,
          resueltos: [...before.resueltos, id], ejercicio: id, respuesta: answer,
        }));
        if (!active()) return;
        feedback.textContent += saved
          ? ` Saldo actualizado: ${state.saldo} créditos.`
          : " No pudimos guardar los créditos. Pulsa Comprobar respuesta para reintentar.";
        button.disabled = saved;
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
}
