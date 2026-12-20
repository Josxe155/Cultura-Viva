import { db, guestCommitments } from "/js/firebase-client.js?v=compromisos1";
import { signInAnonymously } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, startAfter, where, writeBatch,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const pageSize = 20;

function entryCard(text, name) {
  const card = document.createElement("article");
  card.className = "cv-resource";
  const description = document.createElement("p");
  if (name) {
    const author = document.createElement("strong");
    author.textContent = name;
    description.append(author, " se compromete a: ");
  }
  description.append(text);
  card.append(description);
  return card;
}

function allowRemoval(card, remove, status, active) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "auth-button";
  button.textContent = "Eliminar compromiso";
  button.onclick = async () => {
    button.disabled = true;
    try {
      await remove();
      if (!active()) return;
      card.remove();
      status.textContent = "Compromiso eliminado.";
    } catch {
      if (!active()) return;
      status.textContent = "No se pudo eliminar el compromiso.";
      button.disabled = false;
    }
  };
  card.append(button);
}

function loadPrivate(root, user, status, active) {
  const previous = root.querySelector("#previousCommitments");
  const list = root.querySelector("#privateCommitmentList");
  const more = root.querySelector("#morePrivateCommitments");
  if (!user) return;
  let cursor;
  let opened = false;
  async function load() {
    more.disabled = true;
    try {
      const entries = collection(db, "compromisosPersonales", user.uid, "entradas");
      const filters = [orderBy("creadoEn", "desc"), limit(pageSize)];
      if (cursor) filters.push(startAfter(cursor));
      const page = await getDocs(query(entries, ...filters));
      if (!active()) return;
      page.forEach((entry) => {
        const card = entryCard(entry.data().texto);
        allowRemoval(card, () => deleteDoc(entry.ref), status, active);
        list.append(card);
      });
      cursor = page.docs?.at(-1) || cursor;
      more.hidden = page.size !== pageSize;
    } catch {
      if (active()) status.textContent = "No se pudieron cargar los compromisos privados.";
    } finally {
      more.disabled = false;
    }
  }
  previous.hidden = false;
  more.onclick = load;
  previous.ontoggle = async () => {
    if (!previous.open || opened || !active()) return;
    opened = true;
    await load();
    try {
      const legacy = (await getDoc(doc(db, "usuarios", user.uid))).data();
      if (!active()) return;
      if (legacy?.compromiso) list.append(entryCard(legacy.compromiso));
      if (!list.childElementCount) list.textContent = "No hay compromisos privados anteriores.";
    } catch {
      // The legacy field does not affect the newer entries.
    }
  };
  if (previous.open) void previous.ontoggle();
}

export async function showCommitments(root, user, admin, active) {
  const form = root.querySelector("form");
  const identity = root.querySelector("#commitmentIdentity");
  const status = root.querySelector("[role=status]");
  const list = root.querySelector("#commitmentList");
  const more = root.querySelector("#moreCommitments");
  const submit = form.querySelector("button[type=submit]");
  let cursor;
  let author = user;
  let authorDb = db;
  let lastSubmission = 0;
  const owned = new Set();
  identity.replaceChildren();
  list.replaceChildren();
  const label = document.createElement("label");
  label.className = user ? "commitment-checkbox" : "";
  const field = document.createElement("input");
  field.name = "autor";
  if (user) {
    field.type = "checkbox";
    label.append(field, " Mostrar mi nombre de Google");
    label.hidden = !user.displayName || user.displayName.length > 120;
  } else {
    field.type = "text";
    field.maxLength = 120;
    field.autocomplete = "name";
    label.append("Nombre (opcional)", field);
  }
  identity.append(label);
  status.textContent = "";
  form.hidden = false;
  submit.disabled = false;

  function render(id, data) {
    const card = entryCard(data.texto, data.nombre);
    if (admin || owned.has(id)) {
      allowRemoval(card, async () => {
        const batch = writeBatch(authorDb);
        batch.delete(doc(authorDb, "compromisosPublicos", id));
        batch.delete(doc(authorDb, "compromisosAutores", id));
        await batch.commit();
      }, status, active);
    }
    return card;
  }

  const ownership = (async () => {
    if (!author) {
      const guest = guestCommitments();
      await guest.auth.authStateReady();
      if (!active()) return;
      author = guest.auth.currentUser;
      authorDb = guest.db;
    }
    if (!author) return;
    const mine = await getDocs(query(collection(authorDb, "compromisosAutores"), where("uid", "==", author.uid)));
    mine.forEach((entry) => owned.add(entry.id));
  })().catch(() => {
    // The public feed remains available if the owner's entries cannot be loaded.
  });

  async function load() {
    more.disabled = true;
    try {
      const filters = [orderBy("creadoEn", "desc"), limit(pageSize)];
      if (cursor) filters.push(startAfter(cursor));
      const entries = await getDocs(query(collection(db, "compromisosPublicos"), ...filters));
      await ownership;
      if (!active()) return;
      entries.forEach((entry) => {
        if ([...list.children].some((card) => card.dataset.id === entry.id)) return;
        const card = render(entry.id, entry.data());
        card.dataset.id = entry.id;
        list.append(card);
      });
      cursor = entries.docs?.at(-1) || cursor;
      more.hidden = entries.size !== pageSize;
    } catch {
      if (active()) status.textContent = "No se pudieron cargar los compromisos de la comunidad.";
    } finally {
      more.disabled = false;
    }
  }

  more.onclick = load;
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (!active() || submit.disabled) return;
    const text = form.elements.texto.value.trim();
    if (!text) {
      status.textContent = "Escribe un compromiso antes de publicarlo.";
      return;
    }
    if (Date.now() - lastSubmission < 30000) {
      status.textContent = "Espera 30 segundos entre publicaciones.";
      return;
    }
    submit.disabled = true;
    status.textContent = "Publicando…";
    try {
      let name = user ? "" : field.value.trim();
      if (user && !label.hidden && field.checked) {
        name = (await user.getIdTokenResult()).claims.name || "";
        if (!name || name.length > 120) {
          status.textContent = "Tu cuenta no tiene un nombre público disponible. Puedes publicar solo el texto.";
          return;
        }
      }
      await ownership;
      if (!active()) return;
      if (!author) {
        const guest = guestCommitments();
        author = (await signInAnonymously(guest.auth)).user;
        authorDb = guest.db;
      }
      if (!active()) return;
      const ref = doc(collection(authorDb, "compromisosPublicos"));
      const batch = writeBatch(authorDb);
      batch.set(ref, { texto: text, nombre: name, creadoEn: serverTimestamp() });
      batch.set(doc(authorDb, "compromisosAutores", ref.id), { uid: author.uid, creadoEn: serverTimestamp() });
      batch.set(doc(authorDb, "compromisosEnvios", author.uid), { id: ref.id, fecha: serverTimestamp() });
      await batch.commit();
      if (!active()) return;
      lastSubmission = Date.now();
      owned.add(ref.id);
      const card = render(ref.id, { texto: text, nombre: name });
      card.dataset.id = ref.id;
      list.prepend(card);
      form.reset();
      status.textContent = "Compromiso publicado.";
    } catch (error) {
      if (!active()) return;
      status.textContent = error.code === "permission-denied"
        ? "No se pudo publicar. Si acabas de publicar otro compromiso, espera 30 segundos."
        : "No se pudo publicar el compromiso. Revisa tu conexión y vuelve a intentarlo.";
    } finally {
      if (active()) submit.disabled = false;
    }
  };
  loadPrivate(root, user, status, active);
  await load();
}
