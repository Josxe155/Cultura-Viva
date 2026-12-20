import { googleAvatar, googlePhoto } from "/js/google-photo.js?v=perfil-foto1";
import { commitmentPreferences, saveCommitmentPreferences } from "/js/profile-preferences.js?v=perfil-foto1";
import { readRegistration, registerSchool, saveRegistration, syncRegistrationPhoto } from "/js/registro.js?v=cursos1";
import { db } from "/js/firebase-client.js?v=menu-editor1";
import {
  doc,
  getDocFromServer,
  setDoc,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const roles = { docente: "Docente", estudiante: "Estudiante" };
const briefcase =
  '<path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><rect x="3" y="7" width="18" height="14" rx="3"/><path d="M3 11q9 5 18 0m-9 1v3"/>';
const person =
  '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2Z"/>';
const icon = (path) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + "</svg>";
const date = (value) =>
  value && Number.isFinite(Date.parse(value))
    ? new Date(value).toLocaleDateString("es-EC", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Sin fecha";
function avatar(user) {
  return googleAvatar(user.displayName || user.email, googlePhoto(user));
}

function renderRoleChoice(dialog, guest) {
  dialog.innerHTML = `<div class="cv-intro">
      <img src="/assets/logo.svg?v=2" alt="Cultura Viva" width="62" height="62">
      <p class="cv-kicker">Te damos la bienvenida</p>
      <h2 id="profile-title">¿Eres docente o eres estudiante?</h2>
      <p>${guest ? "Elige tu perfil para entrar a la página." : "Confirma tu perfil escolar. Esta elección será definitiva."}</p></div>
      <form class="cv-choice">
      <div class="cv-roles">${Object.entries(roles)
        .map(
          ([key, title]) =>
            `<label><input type="radio" name="rol" value="${key}" required><span>${icon(key === "docente" ? briefcase : person)}<strong>${title}</strong></span></label>`,
        )
        .join("")}</div>
      <p role="status"></p>
      <button class="btn" type="submit" disabled>${guest ? "Continuar" : "Confirmar mi elección"}</button>
      ${guest ? "" : '<button class="cv-text" type="button">Cerrar sesión</button>'}</form>`;
}

const draftKey = "cv-registro-entrada";
const seenKey = "cv-registro-entrada-completa";
let draft;
let seen = false;
try {
  draft = JSON.parse(sessionStorage.getItem(draftKey) || "null");
  seen = localStorage.getItem(seenKey) === "1";
} catch {
  // In-memory state still works when the browser blocks storage.
}

function markRegistered() {
  seen = true;
  draft = null;
  try {
    localStorage.setItem(seenKey, "1");
    sessionStorage.removeItem(draftKey);
  } catch {}
}

export function guestCourse() {
  return draft?.rol === "estudiante" ? draft.curso : undefined;
}

export function guestEntry() {
  if (seen || Object.hasOwn(roles, draft?.rol)) return null;
  const dialog = document.createElement("dialog");
  dialog.className = "cv-profile cv-entry";
  dialog.setAttribute("aria-labelledby", "profile-title");
  dialog.addEventListener("cancel", (event) => event.preventDefault());
  document.body.append(dialog);
  let finish;
  const completed = new Promise((resolve) => (finish = resolve));
  function destroy() {
    dialog.close();
    dialog.remove();
    finish();
  }
  function choose() {
    renderRoleChoice(dialog, true);
    const form = dialog.querySelector("form");
    const button = form.querySelector("button");
    form.onchange = () => (button.disabled = false);
    form.onsubmit = (event) => {
      event.preventDefault();
      const role = new FormData(form).get("rol");
      if (!Object.hasOwn(roles, role)) return;
      registerSchool(dialog, null, role, null, (fields) => {
        draft = fields;
        try {
          sessionStorage.setItem(draftKey, JSON.stringify(fields));
        } catch {}
        destroy();
      }, choose);
      dialog.querySelector("input,select")?.focus();
      dialog.scrollTop = 0;
    };
    if (dialog.open) form.querySelector("input")?.focus();
  }
  choose();
  dialog.showModal();
  return { completed, destroy };
}

export function profileSession(user, active, logout, onIdentityChange) {
  const ref = doc(db, "perfiles", user.uid);
  const dialog = document.createElement("dialog");
  dialog.className = "cv-profile";
  dialog.setAttribute("aria-labelledby", "profile-title");
  document.body.append(dialog);
  let role, registration,
    resolve,
    access = "Verificando…";
  const completed = new Promise((done) => (resolve = done));
  dialog.addEventListener("cancel", (event) => {
    if (!registration) event.preventDefault();
  });
  function show() {
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function chooser() {
    renderRoleChoice(dialog, false);
    const form = dialog.querySelector("form"),
      submit = form.querySelector(".btn"),
      cancel = form.querySelector(".cv-text"),
      message = form.querySelector("[role=status]");
    if (Object.hasOwn(roles, draft?.rol)) {
      form.elements.rol.value = draft.rol;
      submit.disabled = false;
    }
    form.onchange = () => (submit.disabled = false);
    cancel.onclick = () => logout(message);
    form.onsubmit = async (event) => {
      event.preventDefault();
      const selected = new FormData(form).get("rol");
      if (!active() || !Object.hasOwn(roles, selected) || submit.disabled)
        return;
      submit.disabled = true;
      message.textContent = "Guardando…";
      form
        .querySelectorAll("input")
        .forEach((input) => (input.disabled = true));
      try {
        await setDoc(ref, { rol: selected });
        if (!active()) return;
        role = selected;
        await completeRegistration();
      } catch (error) {
        if (!active()) return;
        if (error.code === "permission-denied") {
          // Another tab may have saved the profile first.
          await read();
          return;
        }
        message.textContent =
          "No se pudo guardar. Revisa tu conexión y vuelve a intentarlo.";
        form
          .querySelectorAll("input")
          .forEach((input) => (input.disabled = false));
        submit.disabled = false;
      }
    };
    show();
  }
  function enrollment() {
    registerSchool(dialog, user, role, registration, (record) => {
      if (!active()) return;
      if (registration) {
        registration = record;
        details();
      } else {
        registration = record;
        markRegistered();
        dialog.close();
        resolve(true);
      }
    }, registration ? details : logout, draft?.rol === role ? draft : null);
    show();
  }
  async function completeRegistration() {
    try {
      registration = await readRegistration(user);
      if (!active()) return;
      if (!registration && draft?.rol === role) {
        const { rol, ...fields } = draft;
        registration = await saveRegistration(user, rol, fields);
      }
    } catch {
      if (!active()) return;
      dialog.innerHTML = `<h2 id="profile-title">No pudimos completar tu registro</h2>
        <p>Revisa tu conexión e inténtalo otra vez.</p>
        <button class="btn" type="button">Reintentar</button>
        <button class="cv-text" type="button">Cerrar sesión</button><p role="status"></p>`;
      dialog.querySelector(".btn").onclick = completeRegistration;
      dialog.querySelector(".cv-text").onclick = () => logout(dialog.querySelector("[role=status]"));
      show();
      return;
    }
    if (!active()) return;
    if (registration) {
      void syncRegistrationPhoto(user, registration).catch(() => {});
      markRegistered();
      dialog.close();
      resolve(true);
    } else enrollment();
  }
  function settings() {
    const controls = document.createElement("details");
    controls.className = "profile-settings";
    controls.innerHTML = `<summary>Configuración del perfil</summary>
      <div class="profile-settings-body">
        <button type="button" class="auth-button" data-refresh-google>Actualizar perfil de Google</button>
        <a href="https://myaccount.google.com/" target="_blank" rel="noopener noreferrer">Gestionar mi cuenta de Google</a>
        <fieldset>
          <legend>Preferencias para compromisos</legend>
          <p>Se aplican al abrir el formulario en este navegador. Puedes cambiarlas antes de publicar.</p>
          <label><input type="checkbox" name="commitmentName"> Mostrar mi nombre</label>
          <label><input type="checkbox" name="commitmentPhoto"> Mostrar mi foto junto al nombre</label>
          <button type="button" class="auth-button" data-reset-preferences>Restablecer preferencias</button>
        </fieldset>
        <p role="status"></p>
      </div>`;
    const name = controls.querySelector("[name=commitmentName]");
    const photo = controls.querySelector("[name=commitmentPhoto]");
    const status = controls.querySelector("[role=status]");
    const refresh = controls.querySelector("[data-refresh-google]");
    function updateOptions() {
      const preferences = commitmentPreferences(user.uid);
      name.disabled = !user.displayName || user.displayName.length > 120;
      name.checked = !name.disabled && preferences.name;
      photo.disabled = !name.checked || !googlePhoto(user);
      photo.checked = !photo.disabled && preferences.photo;
    }
    function savePreferences(showName, showPhoto, message) {
      try {
        saveCommitmentPreferences(user.uid, showName, showPhoto);
        status.textContent = message;
      } catch {
        status.textContent = "El navegador no pudo guardar las preferencias.";
      }
      updateOptions();
    }
    name.onchange = photo.onchange = () => savePreferences(name.checked, photo.checked, "Preferencias guardadas.");
    controls.querySelector("[data-reset-preferences]").onclick = () =>
      savePreferences(false, false, "Preferencias restablecidas.");
    refresh.onclick = async () => {
      refresh.disabled = true;
      status.textContent = "Actualizando…";
      try {
        await user.reload();
        await user.getIdToken(true);
        if (!active() || !controls.isConnected) return;
        dialog.querySelector(".cv-identity .cv-avatar").replaceWith(avatar(user));
        dialog.querySelector("#profile-title").textContent = user.displayName || "Mi cuenta";
        dialog.querySelector(".cv-email").textContent = user.email || "";
        onIdentityChange?.();
        updateOptions();
        await syncRegistrationPhoto(user, registration);
        status.textContent = googlePhoto(user)
          ? "Nombre y foto de Google actualizados."
          : "Perfil actualizado. Google no tiene una foto disponible.";
      } catch {
        if (active()) status.textContent = "No se pudo completar la actualización. Inténtalo de nuevo.";
      } finally {
        refresh.disabled = false;
      }
    };
    updateOptions();
    return controls;
  }

  function details() {
    if (!role || !active()) return;
    dialog.innerHTML = `<button class="cv-dismiss" type="button" aria-label="Cerrar perfil">×</button>
      <div class="cv-identity"><p class="cv-kicker">Mi perfil</p><h2 id="profile-title"></h2><p class="cv-email"></p></div>
      <dl></dl>`;
    dialog.querySelector(".cv-identity").prepend(avatar(user));
    dialog.querySelector("h2").textContent = user.displayName || "Mi cuenta";
    dialog.querySelector(".cv-email").textContent = user.email || "";
    for (const [name, value] of [
      ["Perfil educativo", roles[role]],
      ...(role === "estudiante"
        ? [["Curso", [registration?.curso, registration?.especialidad].filter(Boolean).join(" · ")]]
        : [["Función", registration?.funcion || "Por registrar"], ["Verificación", {
          pendiente: "En revisión", aprobado: "Docente verificado", rechazado: "Rechazada",
        }[registration?.estado] || "Pendiente"]]),
      ["Acceso", access],
      ["Cuenta de Google", user.emailVerified ? "Verificada" : "Sin verificar"],
      ["Miembro desde", date(user.metadata?.creationTime)],
      ["Último inicio de sesión", date(user.metadata?.lastSignInTime)],
    ]) {
      const dt = document.createElement("dt"),
        dd = document.createElement("dd");
      dt.textContent = name;
      if (name === "Acceso") dd.dataset.access = "";
      dd.textContent = value;
      dialog.querySelector("dl").append(dt, dd);
    }
    dialog.querySelector(".cv-dismiss").onclick = () => dialog.close();
    const badge = document.createElement("div");
    badge.className = "aula-profile-badge";
    dialog.append(badge);
    void showTitle(badge);
    if (role === "estudiante" || registration?.estado === "rechazado") {
      const edit = document.createElement("button");
      edit.className = "cv-text";
      edit.type = "button";
      edit.textContent = role === "estudiante" ? "Actualizar curso" : "Enviar nueva solicitud";
      edit.onclick = enrollment;
      dialog.append(edit);
    }
    if (role === "docente") {
      const link = document.createElement("a");
      link.className = "btn";
      link.href = "/recursos#aportes";
      link.textContent = "Aportes docentes";
      dialog.append(link);
    }
    const shortcuts = document.createElement("div");
    shortcuts.className = "profile-shortcuts";
    shortcuts.innerHTML = '<a href="/aula">Aula de práctica</a><a href="/compromiso">Compromisos</a>';
    dialog.append(shortcuts, settings());
    show();
    dialog.querySelector(".cv-dismiss").focus();
  }
  async function showTitle(container) {
    try {
      const [{ titleBadge }, progress] = await Promise.all([
        import("/js/aula-catalogo.mjs?v=menu-editor1"),
        getDocFromServer(doc(db, "progresoAula", user.uid)),
      ]);
      if (active() && container.isConnected) {
        const link = document.createElement("a");
        link.href = "/aula";
        link.innerHTML = titleBadge(progress.data()?.titulo ?? 0);
        container.append(link);
      }
    } catch {
      // The account details remain usable if progress is unavailable.
    }
  }
  async function read() {
    dialog.innerHTML =
      '<h2 id="profile-title">Mi perfil</h2><p role="status"></p><button class="cv-text">Cerrar sesión</button>';
    dialog.querySelector("button").onclick = () =>
      logout(dialog.querySelector("[role=status]"));
    try {
      const snapshot = await getDocFromServer(ref);
      if (!active()) return;
      const saved = snapshot.data()?.rol;
      if (Object.hasOwn(roles, saved)) {
        role = saved;
        await completeRegistration();
      } else if (Object.hasOwn(roles, draft?.rol)) {
        const selected = draft.rol;
        await setDoc(ref, { rol: selected });
        if (!active()) return;
        role = selected;
        await completeRegistration();
      } else chooser();
    } catch {
      if (!active()) return;
      show();
      dialog.querySelector("h2").textContent = "No pudimos leer tu perfil";
      dialog.querySelector("p").textContent =
        "Comprueba tu conexión y vuelve a intentarlo.";
      const retry = document.createElement("button");
      retry.className = "btn";
      retry.textContent = "Reintentar";
      retry.onclick = read;
      dialog.querySelector("button").before(retry);
    }
  }
  read();
  return {
    completed,
    course: () => role === "estudiante" ? registration?.curso : undefined,
    avatar: () => avatar(user),
    open: details,
    setAdmin(value) {
      access = value ? "Administrador" : "Miembro";
      const row = dialog.querySelector("[data-access]");
      if (row) row.textContent = access;
    },
    destroy() {
      resolve(false);
      dialog.close();
      dialog.remove();
    },
  };
}
