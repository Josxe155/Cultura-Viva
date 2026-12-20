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
const temas = {
  estilo:
    "¿Qué le dirías al grupo para detener la burla y apoyar a tu compañera?",
  uniforme:
    "Tu compañero no tiene el uniforme completo. ¿Cómo puedes ayudarlo sin avergonzarlo?",
  convivencia:
    "En el grupo del curso comparten una foto sin permiso. ¿Cómo intervendrías?",
  valores: "Un amigo quiere copiar tu tarea. ¿Cómo lo ayudarías a aprender?",
  festividades:
    "¿Cómo organizarías una celebración en la que nadie se quede fuera?",
  navidad: "¿Qué podrías regalarle a alguien sin gastar dinero?",
  reciclaje: "¿Qué residuo de tu recreo podrías evitar mañana?",
  areas: "¿Cómo recuperarías una zona verde descuidada del colegio?",
  embarazo:
    "¿Qué harías si alguien difunde rumores sobre la vida privada de una compañera?",
  invierno: "¿Qué harías si el camino habitual al colegio está inundado?",
  pirotecnia:
    "Un amigo quiere encender un petardo en un parque. ¿Qué alternativa propondrías?",
  recursos:
    "¿Cómo comprobarías si la información que encontraste es confiable?",
  bienestar:
    "¿Qué frase amable podrías decirle a alguien que se compara con otras personas?",
};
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
  if (!temas[tema] && !buzon) return;
  main.querySelector("[data-reflexion]")?.remove();
  const box = document.createElement("section");
  box.className = "respuesta-viva wrap";
  box.dataset.reflexion = "";
  (buzon ? main.querySelector("#buzon") : main).append(box);
  box.innerHTML = buzon
    ? "<h2>Buzón de sugerencias</h2><p>Solo el equipo administrador verá tu sugerencia. Puedes actualizarla cuando quieras.</p>"
    : `<p class="eyebrow">REFLEXIÓN PERSONAL</p><h2>${temas[tema]}</h2><p>Solo tú puedes leer tu respuesta. Evita incluir nombres o información privada.</p>`;
  if (!user) {
    login(
      box,
      buzon
        ? "Inicia sesión para enviar una sugerencia"
        : "Inicia sesión para responder",
    );
    return;
  }
  if (!buzon) {
    const mark = document.createElement("button");
    mark.className = "btn";
    mark.textContent = "Marcar tema como revisado";
    mark.onclick = async () => {
      mark.disabled = true;
      try {
        await guardar(user, "temas/" + tema, true);
        mark.textContent = "✓ Tema revisado";
      } catch {
        mark.disabled = false;
        mark.textContent = "Reintentar guardar el tema";
      }
    };
    box.append(mark);
    leer(user, "temas/" + tema)
      .then((ok) => {
        if (ok) {
          mark.disabled = true;
          mark.textContent = "✓ Tema revisado";
        }
      })
      .catch(() => {});
  }
  const form = document.createElement("form");
  form.className = "school-form";
  form.innerHTML = `<label>${buzon ? "Mi sugerencia" : "Mi respuesta"}<textarea rows="4" required maxlength="800"></textarea></label><button class="btn" disabled>${buzon ? "Enviar sugerencia" : "Guardar respuesta"}</button><p role="status"></p>`;
  box.append(form);
  const [input, send, status] = form.children;
  const field = input.firstElementChild;
  const key = "respuestas/" + tema,
    ref = doc(db, "buzon", user.uid);
  try {
    field.value =
      (buzon ? (await getDoc(ref)).data()?.texto : await leer(user, key)) || "";
    send.disabled = false;
  } catch {
    status.textContent =
      "No se pudo cargar tu texto. Recarga para volver a intentarlo.";
  }
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!active() || send.disabled || !field.value.trim()) return;
    send.disabled = true;
    try {
      if (buzon)
        await setDoc(ref, {
          texto: field.value.trim(),
          fecha: serverTimestamp(),
        });
      else await guardar(user, key, field.value.trim());
      status.textContent = buzon
        ? "Gracias por tu sugerencia."
        : "Respuesta guardada en tu cuenta.";
    } catch {
      status.textContent = "No se guardó. Comprueba tu conexión.";
    } finally {
      send.disabled = false;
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
  box.innerHTML = `${titleBadge(p.titulo || 0)}<div class="profile-stats"><span><strong>${done} / ${bank.length}</strong> Ejercicios</span><span><strong>${moneda} ${p.saldo || 0}</strong> Puntos Viva</span></div>
 <section class="racha"><h3>🔥 ${r.actual} días de racha</h3><p>Mejor racha · ${r.mejor} días</p>
 <div class="dias">${[..."LMXJVSD"].map((s, i) => `<b class="${days.has(start + i) ? "hecho" : ""}">${s}</b>`).join("")}</div>
 <p>Completa una actividad al día. Tienes ${r.quedan} recuperaciones para cubrir un día perdido.</p>
 ${r.recuperar ? '<button class="btn">Recuperar ayer</button>' : ""}</section>
 <h3>Resumen semanal</h3><p>${week / 5} ejercicios nuevos · +${week} Puntos Viva</p>
 <div class="avance">Consultando tus temas…</div><h3>Mis insignias</h3><div class="insignias">${[
   [p.resueltos?.length, "🌟 Primer acierto"],
   [r.mejor >= 3, "🔥 Tres días"],
   [r.mejor >= 7, "🏅 Una semana"],
   [p.compras?.length, "🌱 Jardín propio"],
   [week >= 25, "🚀 Cinco en una semana"],
   [done === bank.length, "🏆 Curso completo"],
 ]
   .map(
     ([ok, label]) =>
       `<span class="${ok ? "hecho" : ""}">${ok ? "" : "🔒 "}${label}</span>`,
   )
   .join("")}</div>`;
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
    const [record, dayBoost] = await Promise.all([
      leer(user, ""),
      bonus(user).catch(() => null),
    ]);
    const extra = record || {};
    // El bono solo afecta la puntuación interna, nunca el número de días.
    const streakScore = valorRacha(r.actual, dayBoost, today);
    if (streakScore >= 16) {
      const extraBadge = document.createElement("span");
      extraBadge.className = "hecho";
      extraBadge.textContent = "🌿 Constancia";
      if (meter.isConnected) box.querySelector(".insignias").append(extraBadge);
    }
    const keys = Object.keys(temas),
      count = keys.length,
      read = keys.filter((k) => extra.temas?.[k]).length,
      answers = keys.filter((k) => extra.respuestas?.[k]).length;
    const percent = Math.floor(
      (60 * done) / bank.length +
        (20 * read) / count +
        (15 * answers) / count +
        (extra.compromiso ? 5 : 0),
    );
    meter.innerHTML = `<h3>Progreso general · ${percent}%</h3><progress max="100" value="${percent}"></progress><p>Temas ${read}/${count} · Reflexiones ${answers}/${count} · Compromiso ${extra.compromiso ? "✓" : "pendiente"}</p><small>Ejercicios 60 % · Temas 20 % · Reflexiones 15 % · Compromiso 5 %</small>`;
  } catch {
    meter.textContent = "No se pudo consultar el progreso general.";
  }
}
