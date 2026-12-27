import { catalog as categorias } from "./catalogo.js";
import { db } from "/js/firebase-client.js?v=menu-editor1";
import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
  runTransaction,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { guardar, leer, bonus } from "./viva-db.js";
import { dia, lunes, moneda, rachas, valorRacha } from "./avance.mjs";
import { schoolCourses } from "/js/cursos-escolares.mjs?v=cursos1";
import { temas, aulaBadges, extraBadges } from "./logros.mjs";
export function login(box, text) {
  const b = document.createElement("button");
  b.className = "btn";
  b.type = "button";
  b.textContent = text;
  b.onclick = () => document.querySelector(".nav-login")?.click();
  box.append(b);
}
export async function participacion(user, active) {
  const main = document.querySelector("main"),
    tema = main?.dataset.topic;
  const buzon = !!main?.querySelector("#buzon");
  if (!temas.includes(tema) && !/^cv[a-z]{16}$/.test(tema) && !buzon) return;
  main.querySelector("[data-reflexion]")?.remove();
  if (!buzon) {
    if (user && active()) {
      try {
        const key = "temas/" + tema;
        if (!(await leer(user, key)) && active())
          await guardar(user, key, true);
      } catch {
        /* Se vuelve a comprobar al abrir el tema. */
      }
    }
    return;
  }
  const box = document.createElement("section");
  box.className = "respuesta-viva wrap";
  box.dataset.reflexion = "";
  main.querySelector("#buzon").append(box);
  box.innerHTML =
    "<h2>Buzón de sugerencias</h2><p>Tu cuenta guarda una sugerencia privada. Puedes actualizarla y solo el equipo administrador podrá leerla. Evita incluir datos personales.</p>";
  if (!user) {
    login(box, "Inicia sesión para enviar una sugerencia");
    return;
  }
  const form = document.createElement("form");
  form.className = "school-form";
  const types = {
    "Idea": "¿Qué actividad te gustaría añadir y cómo ayudaría a tu curso?",
    "Error": "¿En qué sección ocurrió? Describe qué hiciste y qué pasó.",
    "Contenido": "¿Qué tema te gustaría ampliar o corregir?",
  };
  form.innerHTML = `<label>Tipo de sugerencia<select>${Object.keys(types).map(k=>`<option>${k}</option>`).join("")}</select></label>
    <label>Mi sugerencia<textarea rows="5" required disabled></textarea></label>
    <small></small><button class="btn" disabled>Enviar sugerencia</button><p role="status"></p>`;
  box.append(form);
  const type = form.querySelector("select"), field = form.querySelector("textarea");
  const count = form.querySelector("small"), send = form.querySelector("button"), status = form.querySelector("p");
  const ref = doc(db, "buzon", user.uid);
  let saved = "";
  const prefix = () => type.value ? "[" + type.value + "] " : "";
  const text = () => prefix() + field.value.trim();
  function update() {
    field.placeholder = types[type.value] || "Escribe tu sugerencia";
    const remaining = 800 - prefix().length;
    field.maxLength = remaining;
    count.textContent = field.value.length + " / " + remaining + " caracteres";
    send.disabled = field.disabled || !field.value.trim() || field.value.length > remaining || saved === text();
    send.textContent = saved ? "Actualizar sugerencia" : "Enviar sugerencia";
  }
  type.onchange = field.oninput = () => {status.textContent = ""; update();};
  type.disabled = true;
  try {
    saved = (await getDoc(ref)).data()?.texto || "";
    if (!active()) return;
    const tag = Object.keys(types).find(k=>saved.startsWith("[" + k + "] "));
    if (saved && !tag) type.add(new Option("General", ""));
    type.value = tag || (saved ? "" : "Idea");
    field.value = saved.slice(prefix().length);
    field.disabled = type.disabled = false;
    update();
  } catch {
    status.textContent = "No se pudo cargar tu texto. Recarga para volver a intentarlo.";
  }
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!active() || send.disabled || !field.value.trim()) return;
    field.disabled = type.disabled = send.disabled = true;
    status.textContent = "Enviando…";
    try {
      await setDoc(ref, { texto: text(), fecha: serverTimestamp() });
      saved = text();
      status.textContent = "Gracias por tu sugerencia. El equipo escolar ya puede leerla.";
    } catch {
      status.textContent = "No se guardó. Comprueba tu conexión.";
    } finally {
      field.disabled = type.disabled = false;
      update();
    }
  };
}
export async function resumen(box, user, course, p, catalog) {
  const { questionsForCourse, subjects, titleBadge } = catalog;
  const id = schoolCourses.find((c) => c.name === course)?.id;
  const bank = subjects.flatMap((s) => (id ? questionsForCourse(s, id) : s[4]));
  const done = bank.filter((q) => p.resueltos?.includes(q[0])).length;
  const r = rachas(p),
    today = dia(),
    start = lunes(today);
  const week = p.semana === start ? p.semanal : 0;
  const days = new Set((p.historial || []).map((a) => a.dia));
  const badgesOpen = box.querySelector(".profile-badges")?.open;
  box.innerHTML = `
    <section class="profile-activity" aria-label="Actividad y progreso">
      <div class="profile-activity-head">
        <h3>Actividad</h3>${titleBadge(p.titulo || 0)}
      </div>
      <div class="profile-stats">
        <span><strong>${done} / ${bank.length}</strong> Ejercicios</span>
        <span><strong>${moneda} ${p.saldo || 0}</strong> Puntos Viva</span>
      </div>
      <div class="racha">
        <h4>🔥 ${r.actual} ${r.actual === 1 ? "DÍA" : "DÍAS"} de racha</h4>
        <p>Récord de ${r.mejor} días · ${r.quedan} recuperaciones</p>
        <div class="dias">${[..."LMXJVSD"].map((s, i) => `<b class="${days.has(start + i) ? "hecho" : ""}">${s}</b>`).join("")}</div>
        <p>${week / 5} ejercicios nuevos y +${week} Puntos Viva esta semana</p>
        ${r.recuperar ? '<button class="btn">Recuperar ayer</button>' : ""}
      </div>
      <div class="avance">Consultando tus temas…</div>
    </section>
    <details class="profile-badges" ${badgesOpen ? "open" : ""}>
      <summary>Mis insignias <small></small></summary>
      <div class="insignias"></div>
    </details>`;
  const badges = box.querySelector(".insignias");
  const badgeCount = box.querySelector(".profile-badges summary small");

  function addBadge(value, goal, icon, name, unit = "") {
    const earned = value >= goal;
    const item = document.createElement("span");
    item.classList.toggle("hecho", earned);
    item.innerHTML = `<b aria-hidden="true">${icon}</b><strong>${name}</strong>
      <small>${earned ? "Conseguida" : Math.min(value, goal) + " / " + goal + (unit ? " " + unit : "")}</small>
      ${earned ? "" : `<progress aria-label="${name}" value="${Math.min(value, goal)}" max="${goal}"></progress>`}`;
    badges.append(item);
  }
  function countBadges() {
    badgeCount.textContent = badges.querySelectorAll(".hecho").length + " conseguidas";
  }
  for (const badge of aulaBadges(p, r, week, done, bank.length)) addBadge(...badge);
  countBadges();
  const recover = box.querySelector(".racha button");
  if (recover)
    recover.onclick = async () => {
      recover.disabled = true;
      try {
        const next = await runTransaction(db, async (tx) => {
          const ref = doc(db, "progresoAula", user.uid),
            old = (await tx.get(ref)).data();
          if (!rachas(old).recuperar || dia() !== today) return old;
          const n = { ...old, puentes: [...(old.puentes || []), today - 1] };
          tx.set(ref, n);
          return n;
        });
        await resumen(box, user, course, next, catalog);
      } catch {
        recover.textContent = "No se pudo recuperar. Reintentar";
        recover.disabled = false;
      }
    };
  const meter = box.querySelector(".avance");
  try {
    const [record, dayBoost, additions] = await Promise.all([
      leer(user, ""),
      bonus(user).catch(() => null),
      categorias(false).catch(() => []),
    ]);
    const extra = record || {};
    // El bono solo afecta la puntuación interna, nunca el número de días.
    const streakScore = valorRacha(r.actual, dayBoost, today);
    if (!meter.isConnected) return;
    if (streakScore >= 16) addBadge(1, 1, "🌿", "Constancia");
    const keys = [...temas, ...additions.map(item => item.clave)],
      count = keys.length,
      read = keys.filter((k) => extra.temas?.[k]).length;
    if(extra.preferencias?.ranking === true && meter.isConnected){
      void import("./ranking.js").then(({syncProfile})=>syncProfile(user,id,{extra,keys,boosts:dayBoost})).catch(()=>{});
    }
    const percent = Math.floor(
      (60 * done) / bank.length +
        (35 * read) / count +
        (extra.compromiso ? 5 : 0),
    );
    for (const badge of extraBadges(extra, read, count)) addBadge(...badge);
    countBadges();
    meter.innerHTML = `<h4>Progreso general <strong>${percent}%</strong></h4>
      <progress aria-label="Progreso general" max="100" value="${percent}"></progress>
      <p>Temas ${read}/${count} · Compromiso ${extra.compromiso ? "completado" : "pendiente"}</p>`;
  } catch {
    meter.textContent = "No se pudo consultar el progreso general.";
  }
}
