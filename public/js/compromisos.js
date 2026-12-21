import {
  googleAvatar,
  supportedPhoto,
} from "/js/google-photo.js?v=perfil-foto1";
import { db } from "/js/firebase-client.js?v=menu-editor1";
import { guardar } from "./viva-db.js";
import { login } from "./comunidad.js";
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  where,
  writeBatch,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const pageSize = 20;
const retentionDays = 7;

function commitmentCutoff() {
  return new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
}

function recentCommitments() {
  return [
    where("creadoEn", ">", commitmentCutoff()),
    orderBy("creadoEn", "desc"),
    limit(pageSize),
  ];
}

function entryCard(text, name, photo) {
  const card = document.createElement("article");
  card.className = "cv-resource";
  const description = document.createElement("p");
  if (name) {
    const author = document.createElement("strong");
    author.textContent = name;
    description.append(author, " ");
  }
  description.append(text);
  if (name) {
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

export async function showCommitments(root, user, admin, active) {
  const form = root.querySelector("form");
  const identity = root.querySelector("#commitmentIdentity");
  const status = root.querySelector("[role=status]");
  const list = root.querySelector("#commitmentList");
  const more = root.querySelector("#moreCommitments");
  const submit = form.querySelector("button[type=submit]");
  let cursor;
  const author = user;
  const authorDb = db;
  let lastSubmission = 0;
  const owned = new Set();
  identity.replaceChildren();
  list.replaceChildren();
  const field = form.elements.texto;
  field.readOnly=false;
  let previewName = user?.displayName || "";
  let previewPhoto = supportedPhoto(user?.photoURL) ? user.photoURL : "";
  if(user) {
    const preview = entryCard("",user.displayName || "Mi cuenta",user.photoURL);
    const message = document.createElement("span");
    preview.querySelector("p").append(message);
    identity.append(preview);
    field.oninput=()=>{
      root.querySelector("#pledgeCount").textContent=field.value.length+" / 500";
      message.textContent=field.value.trim() || "Tu acción aparecerá aquí.";
    };
    field.oninput();
  }
  status.textContent = "";
  form.hidden = !user;
  root.querySelector(".login-compromiso")?.remove();
  if (!user) {
    const gate = document.createElement("div");
    gate.className = "login-compromiso";
    form.before(gate);
    login(gate, "Inicia sesión para publicar");
  }
  submit.disabled = !user;

  function render(id, data) {
    const card = entryCard(data.texto, data.nombre, data.foto);
    if (admin || owned.has(id)) {
      allowRemoval(
        card,
        async () => {
          const batch = writeBatch(authorDb);
          batch.delete(doc(authorDb, "compromisosPublicos", id));
          batch.delete(doc(authorDb, "compromisosAutores", id));
          await batch.commit();
        },
        status,
        active,
      );
    }
    return card;
  }

  const ownership = (async () => {
    if (!author) return;
    const mine = await getDocs(
      query(
        collection(authorDb, "compromisosAutores"),
        where("uid", "==", author.uid),
      ),
    );
    mine.forEach((entry) => owned.add(entry.id));
  })().catch(() => {
    // The public feed remains available if the owner's entries cannot be loaded.
  });

  async function load() {
    more.disabled = true;
    try {
      const filters = recentCommitments();
      if (cursor) filters.push(startAfter(cursor));
      const entries = await getDocs(
        query(collection(db, "compromisosPublicos"), ...filters),
      );
      await ownership;
      if (!active()) return;
      entries.forEach((entry) => {
        if ([...list.children].some((card) => card.dataset.id === entry.id))
          return;
        const card = render(entry.id, entry.data());
        card.dataset.id = entry.id;
        list.append(card);
      });
      cursor = entries.docs?.at(-1) || cursor;
      more.hidden = entries.size !== pageSize;
    } catch {
      if (active())
        status.textContent =
          "No se pudieron cargar los compromisos de la comunidad.";
    } finally {
      more.disabled = false;
    }
  }

  more.onclick = load;
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (!user || !active() || submit.disabled) return;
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
    field.readOnly=true;
    status.textContent = "Publicando…";
    try {
      const {claims} = await user.getIdTokenResult();
      if (!active()) return;
      const name=claims.name || "";
      const photo=supportedPhoto(claims.picture) ? claims.picture : "";
      if (!name || name.length>120) {
        status.textContent="No se pudo confirmar tu nombre. Vuelve a iniciar sesión.";
        return;
      }
      if (name!==previewName || photo!==previewPhoto) {
        previewName=name; previewPhoto=photo;
        identity.querySelector("strong").textContent=name;
        identity.querySelector(".cv-avatar").replaceWith(googleAvatar(name,photo));
        status.textContent="Tu perfil cambió. Revisa la vista previa antes de publicar.";
        return;
      }
      await ownership;
      if (!active()) return;
      const ref = doc(collection(authorDb, "compromisosPublicos"));
      const batch = writeBatch(authorDb);
      const publication = {
        texto: text,
        nombre: name,
        ...(photo ? { foto: photo } : {}),
      };
      batch.set(ref, { ...publication, creadoEn: serverTimestamp() });
      batch.set(doc(authorDb, "compromisosAutores", ref.id), {
        uid: author.uid,
        creadoEn: serverTimestamp(),
      });
      batch.set(doc(authorDb, "compromisosEnvios", author.uid), {
        id: ref.id,
        fecha: serverTimestamp(),
      });
      await batch.commit();
      if (!active()) return;
      void guardar(user, "compromiso", true).catch(() => {});
      lastSubmission = Date.now();
      owned.add(ref.id);
      const card = render(ref.id, publication);
      card.dataset.id = ref.id;
      list.prepend(card);
      form.reset();
      field.oninput();
      status.textContent = "Compromiso publicado.";
    } catch (error) {
      if (!active()) return;
      status.textContent =
        error.code === "permission-denied"
          ? "No se pudo publicar. Si acabas de publicar otro compromiso, espera 30 segundos."
          : "No se pudo publicar el compromiso. Revisa tu conexión y vuelve a intentarlo.";
    } finally {
      if (active()) {submit.disabled = false;field.readOnly=false;}
    }
  };

  await load();
}
