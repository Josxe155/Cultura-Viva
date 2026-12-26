import { catalog } from "./catalogo.js";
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
const temas = [
  "estilo",
  "uniforme",
  "convivencia",
  "valores",
  "festividades",
  "navidad",
  "reciclaje",
  "areas",
  "embarazo",
  "invierno",
  "pirotecnia",
  "recursos",
  "bienestar",
];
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
  box.innerHTML = `${titleBadge(p.titulo || 0)}<div class="profile-stats"><span><strong>${done} / ${bank.length}</strong> Ejercicios</span><span><strong>${moneda} ${p.saldo || 0}</strong> Puntos Viva</span></div>
 <section class="racha"><h3>🔥 ${r.actual} días de racha</h3><p>Mejor racha · ${r.mejor} días</p>
 <div class="dias">${[..."LMXJVSD"].map((s, i) => `<b class="${days.has(start + i) ? "hecho" : ""}">${s}</b>`).join("")}</div>
 <p>Completa una actividad al día. Tienes ${r.quedan} recuperaciones para cubrir un día perdido.</p>
 ${r.recuperar ? '<button class="btn">Recuperar ayer</button>' : ""}</section>
 <h3>Resumen semanal</h3><p>${week / 5} ejercicios nuevos · +${week} Puntos Viva</p>
 <div class="avance">Consultando tus temas…</div><h3>Mis insignias</h3><div class="insignias">${[
   [p.resueltos?.length || 0, 1, "⭐", "Primer acierto", "acierto"],
   [r.mejor, 3, "🔥", "En marcha", "días seguidos"],
   [r.mejor, 7, "🏅", "Semana perfecta", "días seguidos"],
   [
     p.compras?.includes("terreno") ? 1 : 0,
     1,
     "🌱",
     "Jardín propio",
     "terreno",
   ],
   [week / 5, 5, "🚀", "Impulso", "aciertos esta semana"],
   ...[[10,"🎯","Buena puntería"],[25,"📖","Lector constante"],[50,"🧠","Mente curiosa"],[100,"💯","Centenario"],[200,"🔭","Gran explorador"],[300,"🎓","Academia Viva"]].map(([goal,icon,label])=>[p.resueltos?.length||0,goal,icon,label,"aciertos"]),
   [r.mejor,14,"☀️","Dos semanas","días seguidos"],
   [r.mejor,30,"🌙","Un mes de práctica","días seguidos"],
   [week/5,15,"⚡","Semana intensa","aciertos esta semana"],
   [p.rango||0,5,"🎖️","Coleccionista","niveles de título"],
   [p.rango||0,15,"💎","Prisma","niveles de título"],
   [done, bank.length, "🏆", "Curso completo", "ejercicios"],
 ]
   .map(
     ([n, max, icon, name, unit]) =>
       `<span class="${n >= max ? "hecho" : ""}"><b aria-hidden="true">${icon}</b><strong>${name}</strong><small>${n >= max ? "✓ Conseguida" : Math.min(n, max) + " / " + max + " " + unit}</small><progress aria-label="${name}" value="${Math.min(n, max)}" max="${max}"></progress></span>`,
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
    const [record, dayBoost, additions] = await Promise.all([
      leer(user, ""),
      bonus(user).catch(() => null),
      catalog(false).catch(() => []),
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
    const keys = [...temas, ...additions.map(item => item.clave)],
      count = keys.length,
      read = keys.filter((k) => extra.temas?.[k]).length;
    const percent = Math.floor(
      (60 * done) / bank.length +
        (35 * read) / count +
        (extra.compromiso ? 5 : 0),
    );
    for(const [value,goal,icon,label] of [
      [read,5,"🧭","En ruta"],[read,count,"📚","Temas al día"],[extra.compromiso?1:0,1,"🤝","Mi palabra"],
      [extra.jardin?.cesta||0,10,"🌻","Floración"],[extra.jardin?.cesta||0,50,"🍓","Gran cosecha"],
      [extra.jardin?.ampliacion||0,6,"🏡","Valle completo"]
    ]){
      const tile=document.createElement("span");
      const unlocked=value>=goal;
      tile.className=unlocked?"hecho":"";
      tile.innerHTML=`<b aria-hidden="true">${icon}</b><strong>${label}</strong><small>${unlocked?"✓ Conseguida":Number(value)+" / "+goal}</small><progress aria-label="${label}" value="${Math.min(value,goal)}" max="${goal}"></progress>`;
      box.querySelector(".insignias")?.append(tile);
    }
    meter.innerHTML = `<h3>Progreso general · ${percent}%</h3><progress max="100" value="${percent}"></progress><p>Temas ${read}/${count} · Compromiso ${extra.compromiso ? "✓" : "pendiente"}</p><small>Ejercicios 60 % · Temas 35 % · Compromiso 5 %</small>`;
  } catch {
    meter.textContent = "No se pudo consultar el progreso general.";
  }
}
