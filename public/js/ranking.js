import { guardar } from "./viva-db.js";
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
import { supportedPhoto } from "./google-photo.js?v=perfil-foto1";
export function score(p, claims) {
  return {
    nombre: claims.name,
    foto: claims.picture || "",
    semana: p.semana || 0,
    semanal: p.semanal || 0,
    total: p.resueltos.length * 5,
  };
}
export async function ranking(panel, user, weekly = true) {
  panel.innerHTML = '<h2 tabindex="-1">Ranking de Cultura Viva</h2>';
  if (!user) {
    panel.insertAdjacentHTML(
      "beforeend",
      "<p>Inicia sesión para ver el ranking.</p>",
    );
    return;
  }
  panel.insertAdjacentHTML(
    "beforeend",
    `<div class="utensilios rank-tabs"><button aria-pressed="${weekly}">Esta semana</button><button aria-pressed="${!weekly}">Histórico</button></div><p>Puntos ganados, sin descontar compras.</p><ol class="podio"></ol><p role="status">Consultando posiciones…</p><p>Participar muestra tu nombre y foto a otras cuentas. Puedes retirarte.</p><button class="btn" hidden></button>`,
  );
  const [week, total, toggle] = panel.querySelectorAll("button");
  week.onclick = () => ranking(panel, user, true);
  total.onclick = () => ranking(panel, user, false);
  const list = panel.querySelector("ol"),
    status = panel.querySelector("[role=status]");
  const ref = doc(db, "rankingViva", user.uid);
  try {
    const own = await getDoc(ref);
    toggle.hidden = false;
    toggle.textContent = own.exists()
      ? "Salir del ranking"
      : "Participar en el ranking";
    toggle.onclick = async () => {
      toggle.disabled = true;
      try {
        if (own.exists()) {
          await deleteDoc(ref);
          // Si falla, Firestore seguirá comprobando la ausencia de inscripción.
          void guardar(user, "preferencias/ranking", null).catch(() => {});
        } else {
          await guardar(user, "preferencias/ranking", true);
          const { claims } = await user.getIdTokenResult();
          await runTransaction(db, async (tx) => {
            const p = (await tx.get(doc(db, "progresoAula", user.uid))).data();
            tx.set(ref, score(p, claims));
          });
        }
        if (toggle.isConnected) await ranking(panel, user, weekly);
      } catch {
        status.textContent =
          "No se guardó tu elección. Revisa la conexión y vuelve a intentarlo.";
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
      li.querySelector("span").textContent = data.nombre;
      if (supportedPhoto(data.foto)) {
        const img = new Image(42, 42);
        img.alt = "";
        img.referrerPolicy = "no-referrer";
        img.src = data.foto;
        li.firstChild.after(img);
      }
      if(!li.querySelector("img")){
        const avatar=document.createElement("i");
        avatar.textContent=(data.nombre || "?").slice(0,1);
        li.firstChild.after(avatar);
      }
      if(row.id===user.uid)li.classList.add("my-rank");
      list.append(li);
      n++;
    });
    status.textContent = n
      ? "Primeras " + n + " posiciones"
      : "Aún no hay puntuaciones. ¡Anímate a participar!";
  } catch {
    status.textContent =
      "No se pudo cargar el ranking. Reintenta en unos minutos.";
  }
}
