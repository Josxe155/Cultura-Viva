import { googleAvatar, googlePhoto, supportedPhoto } from "/js/google-photo.js?v=perfil-foto1";
import { commitmentPreferences } from "/js/profile-preferences.js?v=perfil-foto1";
import { db, guestCommitments } from "/js/firebase-client.js?v=menu-editor1";
import { signInAnonymously } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, startAfter, where, writeBatch,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const pageSize = 20;
const retentionDays = 7;

function commitmentCutoff() {
  return new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
}

function recentCommitments() {
  return [where("creadoEn", ">", commitmentCutoff()), orderBy("creadoEn", "desc"), limit(pageSize)];
}

function entryCard(text, name, photo) {
  const card = document.createElement("article");
  card.className = "cv-resource";
  const description = document.createElement("p");
  if (name) {
    const author = document.createElement("strong");
    author.textContent = name;
    description.append(author, " se compromete a: ");
  }
  description.append(text);
  if (name && supportedPhoto(photo)) {
    const row = document.createElement("div");
    row.className = "commitment-with-photo";
    row.append(googleAvatar(name, photo, { lazy: true }), description);
    card.append(row);
  } else card.append(description);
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
      const filters = recentCommitments();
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
      if (legacy?.compromiso && legacy.actualizadoEn?.toMillis?.() > commitmentCutoff().getTime()) {
        list.append(entryCard(legacy.compromiso));
      }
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
  const photoLabel = document.createElement("label");
  photoLabel.className = "commitment-checkbox";
  const photoField = document.createElement("input");
  photoField.type = "checkbox";
  photoField.name = "foto";
  photoLabel.append(photoField, " Mostrar también mi foto de Google");
  const hasPhoto = !!(user && googlePhoto(user));
  function syncPhotoOption() {
    photoLabel.hidden = !hasPhoto || label.hidden || !field.checked;
    photoField.disabled = photoLabel.hidden;
    if (photoField.disabled) photoField.checked = false;
  }
  function applyPreferences() {
    if (!user) return;
    const preferences = commitmentPreferences(user.uid);
    field.checked = !label.hidden && preferences.name;
    photoField.checked = preferences.photo;
    syncPhotoOption();
  }
  if (user) {
    field.type = "checkbox";
    label.append(field, " Mostrar mi nombre de Google");
    label.hidden = !user.displayName || user.displayName.length > 120;
    field.onchange = syncPhotoOption;
  } else {
    field.type = "text";
    field.maxLength = 120;
    field.autocomplete = "name";
    label.append("Nombre (opcional)", field);
  }
  identity.append(label);
  if (user) {
    identity.append(photoLabel);
    applyPreferences();
  }
  status.textContent = "";
  form.hidden = false;
  submit.disabled = false;

  function render(id, data) {
    const card = entryCard(data.texto, data.nombre, data.foto);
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
      const filters = recentCommitments();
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
      let photo = "";
      if (user && !label.hidden && field.checked) {
        const { claims } = await user.getIdTokenResult();
        name = claims.name || "";
        if (!photoField.disabled && photoField.checked) {
          if (!supportedPhoto(claims.picture)) {
            status.textContent = "Google no entregó una foto disponible. Puedes publicar solo con tu nombre.";
            return;
          }
          photo = claims.picture;
        }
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
      const publication = { texto: text, nombre: name, ...(photo ? { foto: photo } : {}) };
      batch.set(ref, { ...publication, creadoEn: serverTimestamp() });
      batch.set(doc(authorDb, "compromisosAutores", ref.id), { uid: author.uid, creadoEn: serverTimestamp() });
      batch.set(doc(authorDb, "compromisosEnvios", author.uid), { id: ref.id, fecha: serverTimestamp() });
      await batch.commit();
      if (!active()) return;
      lastSubmission = Date.now();
      owned.add(ref.id);
      const card = render(ref.id, publication);
      card.dataset.id = ref.id;
      list.prepend(card);
      form.reset();
      applyPreferences();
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
