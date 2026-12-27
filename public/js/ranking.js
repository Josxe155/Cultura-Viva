import { loadCover } from "./fondo.js";
import { guardar, leer, bonus } from "./viva-db.js";
import { db } from "/js/firebase-client.js?v=menu-editor1";
import {
  doc,
  collection,
  getDocs,
  getDoc,
  limit,
  orderBy,
  query,
  where,
  deleteDoc,
  runTransaction,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { dia, lunes, moneda } from "./avance.mjs";
import { temas, summary, earned } from "./logros.mjs";
import { titleBadge, titles, subjects, questionsForCourse } from "./aula-catalogo.mjs?v=cursos1";
import { catalog } from "./catalogo.js";
import { googleAvatar } from "./google-photo.js?v=perfil-foto1";
export function score(p, claims, course, previous, context) {
  const complete =
    !!course &&
    subjects.every((subject) =>
      questionsForCourse(subject, course).every(([id]) => p.resueltos.includes(id)),
    );
  return {
    ...summary(p, complete, previous?.insignias, context),
    nombre: safeName(claims.name),
    foto: claims.picture || "",
    semana: p.semana || 0,
    semanal: p.semanal || 0,
    total: p.resueltos.length * 5,
  };
}
const safeName = (name) => (name && !name.includes("@") ? name : "Participante");

async function extras(user) {
  const [extra, boosts, list] = await Promise.all([leer(user, ""), bonus(user), catalog(false)]);
  return { extra: extra || {}, boosts, keys: [...temas, ...list.map((item) => item.clave)] };
}
export async function syncProfile(user, course, context, join = false) {
  const ref = doc(db, "rankingViva", user.uid);
  const { claims } = await user.getIdTokenResult();
  await runTransaction(db, async (tx) => {
    const prev = (await tx.get(ref)).data();
    if (!prev && !join) return;
    const p = (await tx.get(doc(db, "progresoAula", user.uid))).data();
    if (!p) return;
    const data = score(p, claims, course, prev, context);
    if (!prev || Object.keys(data).some((k) => prev[k] !== data[k])) tx.set(ref, data);
  });
}
export async function ranking(panel, user, course, weekly = true, refresh = true) {
  panel.innerHTML = '<h2 tabindex="-1">Ranking de Cultura Viva</h2>';
  if (!user) {
    panel.insertAdjacentHTML("beforeend", "<p>Inicia sesión para ver el ranking.</p>");
    return;
  }
  panel.insertAdjacentHTML(
    "beforeend",
    `<div class="utensilios rank-tabs"><button aria-pressed="${weekly}">Esta semana</button><button aria-pressed="${!weekly}">Histórico</button></div><p>Toca una foto para ver el perfil y sus logros.</p><ol class="podio"></ol><p role="status">Consultando posiciones…</p><p>Al participar compartes tu nombre, foto, fondo, título, puntos, racha e insignias con otras cuentas. Puedes retirarte cuando quieras.</p><button class="btn" hidden></button>`,
  );
  const [week, total, toggle] = panel.querySelectorAll("button");
  week.onclick = () => ranking(panel, user, course, true, false);
  total.onclick = () => ranking(panel, user, course, false, false);
  const list = panel.querySelector("ol"),
    status = panel.querySelector("[role=status]");
  const ref = doc(db, "rankingViva", user.uid);
  try {
    const own = await getDoc(ref);
    if (own.exists() && refresh) {
      await guardar(user, "preferencias/ranking", true).catch(() => {});
      await syncProfile(user, course, await extras(user).catch(() => undefined)).catch(() => {});
    }
    if (!toggle.isConnected) return;
    toggle.hidden = false;
    toggle.textContent = own.exists() ? "Salir del ranking" : "Participar en el ranking";
    toggle.onclick = async () => {
      toggle.disabled = true;
      try {
        if (own.exists()) {
          await deleteDoc(ref);
          // Si falla, Firestore seguirá comprobando la ausencia de inscripción.
          void guardar(user, "preferencias/ranking", null).catch(() => {});
        } else {
          await guardar(user, "preferencias/ranking", true);
          await syncProfile(user, course, await extras(user).catch(() => undefined), true);
        }
        if (toggle.isConnected) await ranking(panel, user, course, weekly, false);
      } catch {
        status.textContent = "No se guardó tu elección. Revisa la conexión y vuelve a intentarlo.";
        toggle.disabled = false;
      }
    };
    const key = weekly ? "semanal" : "total";
    const rows = await getDocs(
      query(
        collection(db, "rankingViva"),
        ...(weekly ? [where("semana", "==", lunes(dia()))] : []),
        orderBy(key, "desc"),
        limit(30),
      ),
    );
    let n = 0;
    rows.forEach((row) => {
      const data = row.data();
      if (!data[key]) return;
      const li = document.createElement("li");
      li.innerHTML = `<b>${["🥇", "🥈", "🥉"][n] || n + 1}</b><span></span><strong>${moneda}${Number(data[key])}</strong>`;
      const name = safeName(data.nombre);
      li.querySelector("span").textContent = name;
      const avatar = document.createElement("button");
      avatar.type = "button";
      avatar.className = "rank-face";
      avatar.setAttribute("aria-label", "Ver perfil de " + name);
      avatar.setAttribute("aria-haspopup", "dialog");
      avatar.append(googleAvatar(name, data.foto));
      avatar.onclick = () => profile(panel, user, row.id, data);
      li.firstChild.after(avatar);
      if (row.id === user.uid) li.classList.add("my-rank");
      list.append(li);
      n++;
    });
    status.textContent = n
      ? "Primeras " + n + " posiciones"
      : "Aún no hay puntuaciones. ¡Anímate a participar!";
  } catch {
    status.textContent = "No se pudo cargar el ranking. Reintenta en unos minutos.";
  }
}

const thumb =
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 21H3V10h4m0 11V10l5-7q4-1 2 7h5a2 2 0 0 1 2 2.5l-1.5 6.6A2.5 2.5 0 0 1 17 21Z"/></svg>';

async function profile(panel, user, uid, data) {
  const dialog = document.createElement("dialog");
  dialog.className = "rank-card";
  dialog.setAttribute("aria-labelledby", "rank-name");
  const mine = uid === user.uid;
  const streak = data.vigencia >= dia() ? data.racha : 0;
  const badges = earned(data);
  const rank = Number.isInteger(data.titulo) && titles[data.titulo] ? data.titulo : 0;
  dialog.innerHTML = `
    <div class="rank-cover"><button aria-label="Cerrar perfil" autofocus>×</button></div>
    <section class="rank-identity">
      <h2 id="rank-name"></h2>
      ${titleBadge(rank)}
      <div class="rank-stats">
        <div><b>🔥 ${streak}</b>${streak === 1 ? "día de racha" : "días de racha"}</div>
        <div><b>${moneda} ${data.total}</b>Puntos ganados</div>
      </div>
    </section>
    <div class="rank-collection">
      <h3>Insignias <small>${badges.length}</small></h3>
      <ul>${badges.map(([, , icon, name]) => `<li><b aria-hidden="true">${icon}</b>${name}</li>`).join("")}</ul>
      ${badges.length ? "" : "<p>Aún sin insignias.</p>"}
    </div>
    <footer class="rank-reactions">
      <button type="button" disabled data-vote="1" aria-pressed="false">${thumb} Me gusta <b>…</b></button>
      <button type="button" disabled data-vote="-1" aria-pressed="false">${thumb} No me gusta <b>…</b></button>
      <small role="status"></small>
    </footer>`;
  const name = safeName(data.nombre);
  dialog.querySelector("h2").textContent = name;
  dialog.querySelector(".rank-identity").prepend(googleAvatar(name, data.foto));
  panel.append(dialog);
  dialog.querySelector(".rank-cover button").onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  dialog.onclick = (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close();
  };
  dialog.showModal();
  void loadCover(dialog.querySelector(".rank-cover"), uid).catch(() => {});
  const totals = doc(db, "rankingViva", uid, "social", "total");
  const voter = doc(db, "rankingViva", uid, "votos", user.uid);
  const status = dialog.querySelector("[role=status]");
  const buttons = [...dialog.querySelectorAll("[data-vote]")];
  function paint({ counts, value }) {
    for (const b of buttons) {
      b.querySelector("b").textContent = counts?.[b.dataset.vote === "1" ? "likes" : "dislikes"] || 0;
      b.setAttribute("aria-pressed", Number(b.dataset.vote) === value);
      b.disabled = mine || Number(b.dataset.vote) === value;
    }
    status.textContent = mine
      ? "Estas son las reacciones que recibiste."
      : value
        ? "Puedes cambiar tu reacción."
        : "";
  }
  try {
    const [all, own] = await Promise.all([getDoc(totals), mine ? null : getDoc(voter)]);
    paint({ counts: all.data(), value: own?.data()?.valor });
  } catch {
    status.textContent = "No se pudieron cargar las reacciones.";
    return;
  }
  if (mine) return;
  for (const b of buttons)
    b.onclick = async () => {
      buttons.forEach((btn) => (btn.disabled = true));
      try {
        const result = await runTransaction(db, async (tx) => {
          const old = (await tx.get(voter)).data()?.valor || 0;
          const prior = (await tx.get(totals)).data() || { likes: 0, dislikes: 0 };
          const value = Number(b.dataset.vote);
          if (value === old) return { value: old, counts: prior };
          const counts = {
            likes: prior.likes + Number(value === 1) - Number(old === 1),
            dislikes: prior.dislikes + Number(value === -1) - Number(old === -1),
          };
          tx.set(voter, { valor: value });
          tx.set(totals, counts);
          return { value, counts };
        });
        paint(result);
      } catch {
        status.textContent = "No se guardó tu reacción. Inténtalo de nuevo.";
        buttons.forEach((btn) => (btn.disabled = btn.matches('[aria-pressed="true"]')));
      }
    };
}
