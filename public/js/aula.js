import { section } from "./medicion.js";
import { cambiar, observar, horaServidor } from "./viva-db.js";
import { actividad, precios, dia, lunes, moneda } from "./avance.mjs";
import { score, ranking } from "./ranking.js";
import { garden } from "./jardin.js";
import { schoolCourses } from "/js/cursos-escolares.mjs?v=cursos1";
import {
  difficulty,
  nextRound,
  roundLevel,
  shuffle,
} from "/js/aula-rondas.mjs?v=cursos1";
import { db } from "/js/firebase-client.js?v=menu-editor1";
import {
  questionsForCourse,
  subjects,
  subjectsForCourse,
  titleBadge,
  titles,
} from "/js/aula-catalogo.mjs?v=cursos1";
import {
  doc,
  getDocFromServer,
  runTransaction,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const emptyProgress = {
  saldo: 0,
  resueltos: [],
  rango: 0,
  titulo: 0,
  ejercicio: "",
  respuesta: "",
};

const byId = (id) => document.getElementById(id);

const pauseMs = 12 * 60 * 60 * 1000;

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
  if (stamp == null) return 0;
  return (typeof stamp === "number" ? stamp : stamp.toMillis()) + pauseMs;
}
function due(progress) {
  // Las partidas antiguas con una o dos vidas no guardaban la fecha del error.
  return (progress.vidas ?? 3) < 3 && pauseEnd(progress) <= horaServidor();
}
function remaining(progress) {
  return due(progress) ? 3 : (progress.vidas ?? 3);
}
function refill(progress) {
  return due(progress) ? { ...progress, vidas: 3, pausaDesde: null } : progress;
}
export async function renderAula(root, user, active, registeredCourse) {
  if (registeredCourse === null) {
    root.textContent =
      "El Aula de práctica ofrece actividades desde octavo hasta tercero de bachillerato.";
    return;
  }
  // Solo un «false» confirmado permite omitir la lectura. Un fallo de
  // Realtime Database no impide el juego ni autoriza publicar la identidad.
  let rankingHint = null;
  const stopRanking = user?.emailVerified
    ? observar(
        user,
        "preferencias/ranking",
        (value) => {
          rankingHint = value;
        },
        () => {
          rankingHint = null;
        },
      )
    : null;
  let state = emptyProgress;
  let view = "materias";
  let previousView;
  let selected;
  let round = [];
  let reviewRound = false;
  let number = 0;
  let busy = false;
  let retryRefillAt = 0;
  let message = "";
  let available = false;
  const ref = user?.emailVerified ? doc(db, "progresoAula", user.uid) : null;
  const memoryKey = "cv-aula-rondas:" + (user?.uid || "visitante");
  function loadMemory() {
    try {
      const saved = JSON.parse(localStorage.getItem(memoryKey));
      if (saved && Array.isArray(saved.practiced) && saved.history)
        return saved;
    } catch {
      // Practice still works with browser storage disabled.
    }
    return { history: {}, practiced: [] };
  }

  const memory = loadMemory();
  const fixedCourse = schoolCourses.find(
    ({ name }) => name === registeredCourse,
  );
  let course =
    fixedCourse ||
    schoolCourses.find(({ id }) => id === memory.course) ||
    schoolCourses[0];
  const practice = new Set(memory.practiced);
  function saveMemory() {
    try {
      localStorage.setItem(memoryKey, JSON.stringify(memory));
    } catch {
      // Keep the current round available in memory.
    }
  }
  const completedExercises = () =>
    new Set(available ? state.resueltos : practice);

  const bank = () =>
    subjectsForCourse(course.id).flatMap((subject) => questionsForCourse(subject, course.id));
  const progress = () => {
    const completed = completedExercises();
    const all = bank();
    return all.filter((q) => completed.has(q[0])).length + " / " + all.length;
  };
  function startRound() {
    const [id] = selected;
    const questions = questionsForCourse(selected, course.id);
    const historyKey = course.id + ":" + id;
    const recent = memory.history[historyKey] ?? memory.history[id];
    const {
      round: next,
      history,
      review,
    } = nextRound(
      questions,
      completedExercises(),
      Array.isArray(recent) ? recent : [],
    );
    reviewRound = review;
    round = next.map((question) => {
      const [key, prompt, answer, options, reason, level] = question;
      const isChoice = Array.isArray(options) && !Array.isArray(options[0]);
      return {
        key,
        prompt,
        answer,
        options: isChoice ? shuffle([answer, ...options]) : options,
        reason,
        level,
        format: isChoice ? "choice" : options === "number" ? "number" : "order",
      };
    });
    memory.history[historyKey] = history;
    saveMemory();
    number = 0;
    section("ejercicio");
    view = "ejercicio";
  }

  function controls() {
    return `<div class="aula-controls">
      <button type="button" data-view="materias" aria-pressed="${view === "materias"}">Asignaturas</button>
      <button type="button" data-view="titulos" aria-pressed="${view === "titulos"}">Colección de títulos</button>
      ${Object.entries({
        jardin: "Jardín Virtual",
        ranking: "Ranking",
        retos: "Retos semanales",
      })
        .map(
          ([id, label]) =>
            `<button type="button" data-view="${id}" aria-pressed="${view === id}">${label}</button>`,
        )
        .join("")}
    </div>`;
  }
  function render(focus = false) {
    if (!active()) return;
    const frame = document.createElement("template");
    frame.innerHTML = `<div class="aula-summary">
      <div>${titleBadge(state.titulo)}<small>Título activo</small></div>
      <div>${moneda}<strong>${state.saldo}</strong><small>Puntos Viva</small></div>
      <div><svg class="metric" viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="4" width="24" height="26" rx="6" fill="#168c83"/><rect x="10" y="2" width="12" height="6" rx="3" fill="#82e6cc"/><path d="m10 17 4 4 8-9" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><strong>${progress()}</strong><small>${user ? "Ejercicios acreditados" : "Ejercicios practicados"}</small></div>
      <div class="aula-lives"><svg class="metric" viewBox="0 0 32 32" aria-hidden="true"><path fill="#ed525c" d="M16 29C10 24 1 18 1 10a8 8 0 0 1 15-3 8 8 0 0 1 15 3c0 8-9 14-15 19"/><path d="M6 11q0-4 4-4" stroke="#ffcecf" stroke-width="3" fill="none" stroke-linecap="round"/></svg><strong>${remaining(state)} / 3</strong><small>Vidas disponibles</small></div>
    </div>
    <p class="aula-note" ${ref && available ? "hidden" : ""}>${
      ref
        ? available
          ? ""
          : "No pudimos cargar tu progreso. Puedes practicar y recargar la página para reintentar."
        : "Practica sin cuenta. Inicia sesión para acumular Puntos Viva y sincronizar el progreso."
    }</p>
    <div class="aula-course">
      ${
        fixedCourse
          ? `<span>Curso</span><strong>${course.name}</strong>`
          : `<label for="aulaCourse">Curso de práctica</label>
      <select id="aulaCourse">${schoolCourses
        .map(
          ({ id, name }) =>
            `<option value="${id}" ${id === course.id ? "selected" : ""}>${name}</option>`,
        )
        .join("")}</select>`
      }
    </div>
    ${controls()}<p id="aulaPause" role="status"></p><p id="aulaNotice" role="status"></p><div id="aulaView"></div>`;
    const summary = root.querySelector(".aula-summary");
    const incoming = frame.content.firstElementChild;
    if (summary) {
      const badge = summary.querySelector(".aula-badge");
      const updated = incoming.querySelector(".aula-badge");
      if (badge.dataset.rank !== updated.dataset.rank) badge.replaceWith(updated);
      const metrics = incoming.querySelectorAll("strong");
      summary.querySelectorAll("strong").forEach((value, i) => {
        if (value.textContent !== metrics[i].textContent) value.textContent = metrics[i].textContent;
      });
      incoming.remove();
      while (summary.nextSibling) summary.nextSibling.remove();
      root.append(frame.content);
    } else root.replaceChildren(frame.content);
    byId("aulaNotice").textContent = message;
    const panel = byId("aulaView");
    if (view === "materias") {
      const completedIds = completedExercises();
      panel.innerHTML = `<h2 tabindex="-1">Elige una asignatura</h2>
        <p>Practica en rondas de hasta tres ejercicios. Al acertar tres ejercicios distintos de un nivel, pasas al siguiente.</p>
        <div class="aula-subjects">
        ${subjectsForCourse(course.id)
          .map((subject) => {
            const [id, name, , color] = subject;
            const questions = questionsForCourse(subject, course.id);
            const completed = questions.filter(([key]) =>
              completedIds.has(key),
            ).length;
            return `<button type="button" data-subject="${id}" style="--accent:${color}">
            <span>${subjectIcon(subjects.indexOf(subject))}</span><strong>${name}</strong>
            <small>${difficulty[roundLevel(questions, completedIds)]} · ${completed} de ${questions.length} completados</small>
            ${id === "matematicas" ? `<small>${course.math}</small>` : ""}
            <progress aria-label="Progreso en ${name}" value="${completed}" max="${questions.length}"></progress>
          </button>`;
          })
          .join("")}</div>`;
    } else if (view === "titulos") renderTitles(panel);
    else if (view === "jardin")
      void garden(
        panel,
        state,
        available ? user : null,
        async function purchase(key) {
          const ok = await change((prev) => {
            const owned = prev.compras || [];
            if (owned.includes(key) || prev.saldo < precios[key]) return prev;
            return {
              ...prev,
              saldo: prev.saldo - precios[key],
              compras: [...owned, key],
            };
          });
          message =
            ok && state.compras?.includes(key)
              ? ""
              : "No se realizó la compra. Comprueba el saldo y tu conexión.";
          if (view === "jardin" && panel.isConnected) {
            byId("aulaNotice").textContent = message;
            await garden(panel, state, available ? user : null, purchase);
          }
        },
      );
    else if (view === "ranking") void ranking(panel, available ? user : null, course.id);
    else if (view === "retos") {
      panel.dataset.week = lunes(dia());
      const week = lunes(dia()),
        days = new Set(
          (state.historial || [])
            .filter((x) => x.dia >= week)
            .map((x) => x.dia),
        ).size;
      const count = state.semana === week ? state.semanal / 5 : 0;
      const [practice, first, goal] = [
        [3, 5, 12],
        [4, 6, 15],
        [3, 8, 18],
        [5, 4, 14],
      ][Math.floor(week / 7) % 4];
      const date = (d) =>
        new Date(d * 86400000).toLocaleDateString("es-EC", {
          day: "numeric",
          month: "short",
          timeZone: "UTC",
        });
      panel.innerHTML =
        `<h2 tabindex="-1">Retos semanales</h2><p>${date(week)} – ${date(week + 6)} · Nuevas metas cada lunes en Ecuador continental</p><div class="week-grid">` +
        [
          [days, practice, `Practica en ${practice} días distintos`],
          [count, first, `Completa ${first} ejercicios nuevos`],
          [count, goal, `Alcanza ${goal} aciertos nuevos esta semana`],
        ]
          .map(
            ([n, max, label],i) =>
              `<article class="cv-note"><p class="eyebrow">${["CONSTANCIA","PRÁCTICA","SUPERACIÓN"][i]}</p><h3>${label}</h3><progress aria-label="${label}" value="${Math.min(n, max)}" max="${max}"></progress><strong>${n >= max ? "✓ Completado" : n + " / " + max}</strong></article>`,
          )
          .join("") + "</div>";
      if (!available) panel.append("Inicia sesión para guardar tus avances.");
    } else renderQuestion(panel);
    updatePause();
    const heading = panel.querySelector("h2");
    if (previousView && previousView !== view && ["materias", "titulos", "ranking", "retos"].includes(view)) {
      panel.classList.add("aula-view-enter");
    }
    previousView = view;
    if (focus) heading?.focus();
  }

  function renderTitles(panel) {
    const groups = [
      ["Títulos básicos", 0, 5],
      ["Títulos de progreso", 5, 10],
      ["Títulos legendarios", 10, 15],
      ["Título supremo", 15, 16],
    ];
    const template = document.createElement("template");
    template.innerHTML = `<h2 tabindex="-1">Colección de títulos</h2>
      <p>Desbloquea los títulos en orden y elige cuál llevar.</p>
      ${groups
        .map(
          ([label, start, end]) => `<h3 class="aula-tier">${label}</h3>
        <div class="aula-titles">${titles
          .slice(start, end)
          .map(({ cost }, position) => {
            const index = start + position;
            const owned = index <= state.rango;
            const equipped = state.titulo === index;
            const next = index === state.rango + 1;
            const label = equipped
              ? "En uso"
              : owned
                ? "Usar título"
                : next
                  ? "Canjear"
                  : "Bloqueado";
            const disabled =
              !available ||
              equipped ||
              (!owned && (!next || state.saldo < cost));
            return `<article class="${equipped ? "equipped" : ""}">${titleBadge(index)}
            <p>${owned ? "En tu colección" : cost + " Puntos Viva"}</p>
            <button type="button" class="btn" data-title="${index}" ${disabled ? "disabled" : ""}>${label}</button></article>`;
          })
          .join("")}</div>`,
        )
        .join("")}`;
    if (!panel.querySelector(".aula-titles")) {
      panel.replaceChildren(template.content);
      return;
    }
    for (const updated of template.content.querySelectorAll("[data-title]")) {
      const button = panel.querySelector(`[data-title="${updated.dataset.title}"]`);
      button.disabled = updated.disabled;
      button.textContent = updated.textContent;
      const item = button.parentElement;
      item.classList.toggle("equipped", updated.parentElement.classList.contains("equipped"));
      item.querySelector("p").textContent = updated.parentElement.querySelector("p").textContent;
    }
  }

  function updatePause() {
    const output = byId("aulaPause");
    if (!output) return;
    if (due(state) && !busy && horaServidor() >= retryRefillAt) {
      if (available) {
        // La transacción relee la cuenta para respetar intentos en otros dispositivos.
        void change(refill).then(saved => {
          if (!active()) return;
          retryRefillAt = saved ? 0 : horaServidor() + 60000;
          updatePause();
        });
      } else state = refill(state);
    }
    const left = remaining(state);
    const lives = root.querySelector(".aula-lives strong");
    if (lives && lives.textContent !== left + " / 3") lives.textContent = left + " / 3";
    const feedback = byId("aulaFeedback");
    if (left === 3 && feedback?.classList.contains("aula-try") && feedback.textContent.includes("Vidas restantes")) {
      feedback.textContent = "Recuperaste tus tres vidas. Ya puedes intentarlo de nuevo.";
    }
    const minutes = Math.max(
      0,
      Math.ceil((pauseEnd(state) - horaServidor()) / 60000),
    );
    const notice = left === 3 ? "" :
      (left ? "" : "Pausa de práctica. ") +
      `Recuperas las 3 vidas en ${Math.floor(minutes / 60)} h ${minutes % 60} min.`;
    if (output.textContent !== notice) output.textContent = notice;
    const submit = byId("aulaAnswer")?.querySelector("button[type=submit]");
    if (submit && !busy)
      submit.disabled = !left || submit.dataset.solved === "yes";
  }

  function renderQuestion(panel) {
    const [, name, , color] = selected;
    const {
      key: id,
      prompt,
      answer: correct,
      options,
      reason: explanation,
      level,
      format,
    } = round[number];
    const already = state.resueltos.includes(id);
    panel.innerHTML = `<article class="aula-exercise" data-exercise="${id}" style="--accent:${color}">
      <p class="aula-subject-label">${name} · ${course.name} · ${difficulty[level]}${reviewRound ? " · Repaso" : ""} · Ejercicio ${number + 1} de ${round.length}</p>
      <h2 tabindex="-1">${prompt}</h2>
      ${already ? "<p>Puntos Viva obtenidos. Puedes volver a practicar.</p>" : ""}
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
      inputs.innerHTML =
        '<label>Respuesta numérica <input type="text" inputmode="decimal" name="answer" required autocomplete="off" maxlength="12"></label>';
    } else if (format === "order") {
      inputs.innerHTML = options
        .map(
          (_, index) => `<label>Frase ${index + 1}
        <select name="answer" required><option value="">Elige una frase</option>
        ${options.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select></label>`,
        )
        .join("");
    } else {
      inputs.innerHTML = `<fieldset><legend>Elige una respuesta</legend>${options
        .map(
          (value) =>
            `<label><input type="radio" name="answer" required value="${value}"> <span>${value}</span></label>`,
        )
        .join("")}</fieldset>`;
    }
    const form = byId("aulaAnswer");
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (busy || !active() || !remaining(state)) return;
      const feedback = byId("aulaFeedback");
      const responses = new FormData(form).getAll("answer");
      const raw =
        format === "number"
          ? responses[0].trim().replace(",", ".")
          : responses.join("|");
      const answer =
        format === "number" && /^-?\d+(?:\.\d+)?$/.test(raw)
          ? String(Number(raw))
          : raw;
      if (answer !== correct) {
        const miss = (before, timestamp) => {
          const lives = remaining(before);
          if (!lives) return before;
          return {
            ...before,
            vidas: lives - 1,
            pausaDesde: timestamp,
            ejercicio: id,
            respuesta: answer,
          };
        };
        let saved = true;
        if (available)
          saved = await change((before) => miss(before, serverTimestamp()));
        else {
          state = miss(state, horaServidor());
        }
        if (!active()) return;
        feedback.className = "aula-feedback aula-try";
        feedback.textContent = saved
          ? "Todavía no. Revisa tu respuesta. Vidas restantes: " +
            remaining(state) +
            "."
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
        root.querySelector(".aula-summary div:nth-child(3) strong").textContent = progress();
        saveMemory();
      }
      if (available) {
        const saved = await change(
          (before) =>
            remaining(before) ? actividad(before, id, answer) : before,
          true,
        );
        if (!active()) return;
        const credited = saved && state.resueltos.includes(id);
        feedback.textContent +=
          already && saved
            ? " Repaso completado."
            : credited
              ? ` Saldo actualizado: ${state.saldo} Puntos Viva.`
              : " No pudimos guardar los Puntos Viva. Pulsa Comprobar respuesta para reintentar.";
        button.dataset.solved = credited ? "yes" : "no";
        updatePause();
      }
    };
  }
  async function change(apply, track = false) {
    if (!available || busy || !active()) return false;
    busy = true;
    try {
      const rankingRef = doc(db, "rankingViva", user.uid);
      let absent = false;
      const result = await runTransaction(db, async (transaction) => {
        absent = false;
        const current = (await transaction.get(ref)).data();
        if (!current) throw new Error("Progreso no inicializado");
        const next = apply(current);
        if (next !== current) {
          if ((track || next.titulo !== current.titulo || next.compras !== current.compras) && rankingHint !== false) {
            const entry = await transaction.get(rankingRef);
            absent = !entry.exists();
            if (entry.exists())
              transaction.set(
                rankingRef,
                score(next, (await user.getIdTokenResult()).claims, course.id, entry.data()),
              );
          }
          transaction.set(ref, next);
        }
        return next;
      });
      if (!active()) return false;
      if (absent && rankingHint === null) {
        // No sobrescribir una inscripción simultánea desde otro dispositivo.
        void cambiar(user, "preferencias/ranking", (old) =>
          old === null ? false : undefined,
        ).catch(() => {});
      }
      state = result;
      if (state.pausaDesde && typeof state.pausaDesde !== "number" && !state.pausaDesde.toMillis) {
        state = { ...state, pausaDesde: horaServidor() };
      }
      root.querySelector(".aula-summary div:nth-child(2) strong").textContent =
        state.saldo;
      root.querySelector(".aula-summary div:nth-child(3) strong").textContent =
        `${progress()}`;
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
      state =
        data ??
        (await runTransaction(db, async (transaction) => {
          const existing = (await transaction.get(ref)).data();
          if (!existing) transaction.set(ref, emptyProgress);
          return existing ?? emptyProgress;
        }));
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
    const selectedCourse = schoolCourses.find(
      ({ id }) => id === event.target.value,
    );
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
    if ("view" in data) {
      if (view === data.view) return;
      view = data.view;
      section(view);
    }
    else if ("step" in data) number += Number(data.step);
    else if ("subject" in data) {
      selected = subjectsForCourse(course.id).find(([id]) => id === data.subject);
      if (!selected) return;
      startRound();
    } else if ("newRound" in data) {
      startRound();
    } else if ("title" in data) {
      const index = Number(data.title);
      button.disabled = true;
      const saved = await change((before) => {
        if (index <= before.rango) return { ...before, titulo: index };
        if (index !== before.rango + 1 || before.saldo < titles[index].cost)
          return before;
        return {
          ...before,
          saldo: before.saldo - titles[index].cost,
          rango: index,
          titulo: index,
        };
      });
      if (!active() || view !== "titulos" || !button.isConnected) return;
      if (saved && state.titulo === index) {
        const top = button.getBoundingClientRect().top;
        root.querySelector(".aula-summary .aula-badge").outerHTML =
          titleBadge(index);
        root.querySelector(
          ".aula-summary div:nth-child(2) strong",
        ).textContent = state.saldo;
        renderTitles(byId("aulaView"));
        const next = root.querySelector(`[data-title="${index}"]`);
        window.scrollBy({
          top: next.getBoundingClientRect().top - top,
          behavior: "instant",
        });
        next.parentElement.tabIndex = -1;
        next.parentElement.focus({ preventScroll: true });
      } else {
        button.disabled = false;
        button.textContent = "Reintentar";
      }
      return;
    } else return;
    render(true);
  };
  render();
  const resume = () => {
    if (active() && !document.hidden) updatePause();
  };
  document.addEventListener("visibilitychange", resume);
  window.addEventListener("pageshow", resume);
  const clock = setInterval(() => {
    if (active()) {
      if (
        view === "retos" &&
        Number(byId("aulaView")?.dataset.week) !== lunes(dia())
      )
        render();
      else updatePause();
    } else {
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
      stopRanking?.();
      clearInterval(clock);
    }
  }, 1000);
}
