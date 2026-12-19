import { db } from "/js/firebase-client.js?v=marcabeli1";
import {
  collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, startAfter,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export async function showCommitments(root, user, active) {
  const form = root.querySelector("form");
  const status = root.querySelector("[role=status]");
  const list = root.querySelector("#commitmentList");
  const more = root.querySelector("#moreCommitments");
  form.hidden = !user?.emailVerified;
  form.onsubmit = null;
  more.hidden = true;
  more.onclick = null;
  list.replaceChildren();
  if (!user?.emailVerified) {
    status.textContent = "Inicia sesión con una cuenta de Google verificada para guardar compromisos.";
    return;
  }
  const entries = collection(db, "compromisosPersonales", user.uid, "entradas");
  let cursor;
  const renderEntry = (text, reference) => {
    const card = document.createElement("article");
    card.className = "cv-resource";
    const description = document.createElement("p");
    description.textContent = text;
    card.append(description);
    if (reference) {
      const remove = document.createElement("button");
      remove.className = "auth-button";
      remove.textContent = "Eliminar compromiso";
      remove.onclick = async () => {
        remove.disabled = true;
        try {
          await deleteDoc(reference);
          if (!active()) return;
          card.remove();
          status.textContent = "Compromiso eliminado.";
        } catch {
          status.textContent = "No se pudo eliminar el compromiso.";
          remove.disabled = false;
        }
      };
      card.append(remove);
    }
    return card;
  };
  async function load() {
    more.disabled = true;
    try {
      const filters = [orderBy("creadoEn", "desc"), limit(20)];
      if (cursor) filters.push(startAfter(cursor));
      const results = await getDocs(query(entries, ...filters));
      if (!active()) return;
      results.forEach((entry) => list.append(renderEntry(entry.data().texto, entry.ref)));
      cursor = results.docs?.at(-1) || cursor;
      more.hidden = results.size !== 20;
    } catch {
      if (active()) status.textContent = "No se pudieron cargar tus compromisos.";
    } finally {
      more.disabled = false;
    }
  }
  status.textContent = "";
  more.onclick = load;
  form.onsubmit = async (event) => {
    event.preventDefault();
    const text = form.elements.texto.value.trim();
    if (!text) {
      status.textContent = "Escribe un compromiso antes de guardarlo.";
      return;
    }
    const button = form.querySelector("button");
    button.disabled = true;
    try {
      const ref = doc(entries);
      await setDoc(ref, { texto: text, creadoEn: serverTimestamp() });
      if (!active()) return;
      list.prepend(renderEntry(text, ref));
      form.reset();
      status.textContent = "Compromiso guardado.";
    } catch {
      status.textContent = "No se pudo guardar el compromiso.";
    } finally {
      button.disabled = false;
    }
  };
  await load();
  try {
    const legacy = (await getDoc(doc(db, "usuarios", user.uid))).data();
    if (active() && legacy?.compromiso) list.append(renderEntry(legacy.compromiso));
  } catch {
    // Existing commitments are independent of the new entries.
  }
}
