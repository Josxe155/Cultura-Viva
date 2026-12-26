import { db } from "/js/firebase-client.js?v=menu-editor1";
import {
  deleteDoc, doc, getDocFromServer, onSnapshot, setDoc,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Presentación exclusivamente. La autorización sigue en adminConfig/admins.
const labels = {
  administrador: ["Administrador", "M12 2 3 6v6q1 7 9 10 8-3 9-10V6Z M7 12l3 3 7-7"],
  creador: ["Creador", "M3 6l5 5 4-8 4 8 5-5-2 11H5Z M6 21h12"],
};
const badgeRef = uid => doc(db, "distintivos", uid);

export function paintBadge(target, type) {
  target.querySelector(".cv-admin-badge")?.remove();
  if (!Object.hasOwn(labels, type)) return;
  const [name, path] = labels[type];
  const mark = document.createElement("span");
  mark.className = "cv-admin-badge";
  mark.dataset.distintivo = type;
  mark.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2"/></svg>${name}`;
  const email = target.querySelector(".cv-email");
  if (email) email.after(mark);
  else target.append(mark);
}

export function watchBadge(uid, update) {
  return onSnapshot(badgeRef(uid), snap => update(snap.data()?.tipo), () => update(null));
}

// Leer solo al desplegar el editor, sin una consulta por cada ficha del directorio.
export function badgeEditor(parent, uid, title = "Distintivo") {
  const ref = badgeRef(uid);
  const editor = document.createElement("details");
  editor.className = "cv-badge-editor";
  editor.innerHTML = `<summary></summary>
    <p>Solo cambia la etiqueta del perfil y del menú. No concede permisos.</p>
    <label>Distintivo del perfil
      <select disabled>
        <option value="">Sin distintivo</option>
        <option value="administrador">Administrador</option>
        <option value="creador">Creador</option>
      </select>
    </label>
    <button class="btn" type="button" disabled>Guardar distintivo</button>
    <small role="status"></small>`;
  const summary = editor.querySelector("summary");
  summary.textContent = title;
  const select = editor.querySelector("select");
  const save = editor.querySelector("button");
  const status = editor.querySelector("small");
  let saved, busy = false;
  function refresh() {
    select.disabled = busy || saved === undefined;
    save.disabled = select.disabled || select.value === saved;
    save.textContent = select.value || !saved ? "Guardar distintivo" : "Retirar distintivo";
  }
  editor.ontoggle = async () => {
    if (!editor.open || busy) return;
    busy = true;
    refresh();
    status.textContent = "Consultando…";
    try {
      saved = (await getDocFromServer(ref)).data()?.tipo || "";
      select.value = saved;
      paintBadge(summary, saved);
      status.textContent = "";
    } catch {
      saved = undefined;
      status.textContent = "Cierra y vuelve a abrir para reintentar.";
    } finally {
      busy = false;
      refresh();
    }
  };
  select.onchange = () => {
    status.textContent = "";
    refresh();
  };
  save.onclick = async () => {
    if (save.disabled) return;
    busy = true;
    const type = select.value;
    refresh();
    status.textContent = "Guardando…";
    try {
      if (type) await setDoc(ref, { tipo: type });
      else await deleteDoc(ref);
      saved = type;
      paintBadge(summary, saved);
      status.textContent = type ? "Distintivo guardado." : "Distintivo retirado.";
    } catch {
      status.textContent = "No se pudo guardar. Inténtalo de nuevo.";
    } finally {
      busy = false;
      refresh();
    }
  };
  parent.append(editor);
}
