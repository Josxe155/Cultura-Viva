import { editCover } from "./fondo.js";
import { paintBadge, watchBadge } from "./distintivos.js";
import { resumen } from "./comunidad.js";
import {
  canChooseCareer,
  currentGrade,
} from "/js/cursos-escolares.mjs?v=cursos1";
import { googleAvatar, googlePhoto } from "/js/google-photo.js?v=perfil-foto1";
import {
  parallels,
  specialties,
  readRegistration,
  registerSchool,
  saveRegistration,
  syncRegistrationPhoto,
} from "/js/registro.js?v=cursos1";
import { db, signInWithGoogle, authErrorMessage } from "/js/firebase-client.js?v=menu-editor1";
import {
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const roles = { docente: "Docente", estudiante: "Estudiante" };
const briefcase =
  '<path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><rect x="3" y="7" width="18" height="14" rx="3"/><path d="M3 11q9 5 18 0m-9 1v3"/>';
const person =
  '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2Z"/>';
const icon = (path) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + "</svg>";
function avatar(user) {
  return googleAvatar(user.displayName || user.email, googlePhoto(user));
}

function renderRoleChoice(dialog, guest) {
  dialog.innerHTML = `<div class="cv-intro">
      <img src="/assets/logo.svg?v=2" alt="Cultura Viva" width="62" height="62">
      <p class="cv-kicker">Te damos la bienvenida</p>
      <h2 id="profile-title">¿Eres docente o eres estudiante?</h2>
      <p>${guest ? "Si eres estudiante, puedes entrar sin cuenta. Si eres docente, completa tu ficha y verifica tu cuenta con Google." : "Confirma tu perfil escolar. Esta elección será definitiva."}</p></div>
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
const teacherKey = "cv-docente-redireccion";
const teacherNotice = "Para registrarte como docente, debes verificar tu cuenta con Google. Así podemos mantener tu sesión activa y vincular tu solicitud a tu identidad. Tus datos siguen aquí para que puedas volver a intentarlo.";
let teacherRequest, interrupted;
export function restoreTeacher(result) {
  try {
    const data = JSON.parse(sessionStorage.getItem(teacherKey) || "null");
    sessionStorage.removeItem(teacherKey);
    if (!data || Date.now() - data.time > 15 * 60 * 1000) return;
    if (result?.user) teacherRequest = data.fields;
    else interrupted = data.fields;
  } catch {}
}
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
  return currentGrade(draft);
}

export function guestEntry(force = false) {
  if (!force && !interrupted && (seen || draft?.rol === "estudiante")) return null;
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
  function teacherForm(previous) {
    registerSchool(dialog, null, "docente", null, async fields => {
      teacherRequest = fields;
      try {
        await signInWithGoogle(() => {
          sessionStorage.setItem(teacherKey, JSON.stringify({ fields, time: Date.now() }));
        });
      } catch (error) {
        teacherRequest = null;
        try { sessionStorage.removeItem(teacherKey); } catch {}
        if (["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled", "auth/redirect-cancelled", "auth/access-denied"].includes(error.code))
          throw new Error(teacherNotice);
        throw new Error(authErrorMessage(error));
      }
    }, choose, previous);
    if (previous) dialog.querySelector("[role=status]").textContent = teacherNotice;
    dialog.scrollTop = 0;
  }
  function choose() {
    renderRoleChoice(dialog, true);
    const adminLogin = document.createElement("button");
    adminLogin.type = "button";
    adminLogin.className = "cv-text";
    adminLogin.textContent = "Ya tengo una cuenta";
    adminLogin.onclick = async () => {
      adminLogin.disabled = true;
      draft = null;
      try { sessionStorage.removeItem(draftKey); } catch {}
      try { await signInWithGoogle(); }
      catch (error) {
        adminLogin.disabled = false;
        dialog.querySelector('[role="status"]').textContent = authErrorMessage(error);
      }
    };
    dialog.append(adminLogin);
    const form = dialog.querySelector("form");
    const button = form.querySelector("button");
    form.onchange = () => (button.disabled = false);
    form.onsubmit = (event) => {
      event.preventDefault();
      const role = new FormData(form).get("rol");
      if (!Object.hasOwn(roles, role)) return;
      if (role === "docente") return teacherForm();
      registerSchool(
        dialog,
        null,
        role,
        null,
        (fields) => {
          draft = fields;
          try {
            sessionStorage.setItem(draftKey, JSON.stringify(fields));
          } catch {}
          destroy();
        },
        choose,
      );
      dialog.querySelector("input,select")?.focus();
      dialog.scrollTop = 0;
    };
    if (dialog.open) form.querySelector("input")?.focus();
  }
  if (interrupted) {
    teacherForm(interrupted);
    interrupted = null;
  } else choose();
  dialog.showModal();
  return { completed, destroy };
}

export function profileSession(user, active, logout, admin) {
  const request = teacherRequest || draft;
  teacherRequest = null;
  const ref = doc(db, "perfiles", user.uid);
  const dialog = document.createElement("dialog");
  dialog.className = "cv-profile";
  dialog.setAttribute("aria-labelledby", "profile-title");
  document.body.append(dialog);
  let role, registration, resolve, badge;
  const unsubscribeBadge = watchBadge(user.uid, value => {
    if (!active()) return;
    badge = value;
    const identity = dialog.querySelector(".cv-identity");
    if (identity) paintBadge(identity, badge);
  });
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
    message.textContent = "Esta cuenta de Google aún no tiene un perfil en Cultura Viva. Elige Docente o Estudiante para completar tu registro.";
    if (Object.hasOwn(roles, request?.rol)) {
      form.elements.rol.value = request.rol;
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
    registerSchool(
      dialog,
      user,
      role,
      registration,
      (record) => {
        if (!active()) return;
        if (record.edadRegistradaEn) {
          location.reload();
          return;
        }
        if (registration) {
          registration = record;
          details();
        } else {
          registration = record;
          if (record.curso === "Bachillerato terminado") {
            markRegistered();
            resolve(true);
            enrollment();
            return;
          }
          markRegistered();
          dialog.close();
          resolve(true);
        }
      },
      registration ? details : logout,
      request?.rol === role ? request : null,
    );
    show();
  }
  async function completeRegistration() {
    try {
      registration = await readRegistration(user);
      if (!active()) return;
      if (!admin && !registration && request?.rol === role &&
          ((role === "estudiante" && request.paralelos?.[request.curso]) ||
           (role === "docente" && request.nombre && request.funcion))) {
        const { rol, ...fields } = request;
        registration = await saveRegistration(user, rol, fields);
      }
    } catch {
      if (!active()) return;
      dialog.innerHTML = `<h2 id="profile-title">No pudimos completar tu registro</h2>
        <p>Revisa tu conexión e inténtalo otra vez.</p>
        <button class="btn" type="button">Reintentar</button>
        <button class="cv-text" type="button">Cerrar sesión</button><p role="status"></p>`;
      dialog.querySelector(".btn").onclick = completeRegistration;
      dialog.querySelector(".cv-text").onclick = () =>
        logout(dialog.querySelector("[role=status]"));
      show();
      return;
    }
    if (!active()) return;
    if (admin && !registration) {
      enterAdmin();
      return;
    }
    if (registration) {
      void syncRegistrationPhoto(user, registration).catch(() => {});
      markRegistered();
      dialog.close();
      resolve(true);
      if (
        registration.curso === "Bachillerato terminado" &&
        !registration.edadRegistradaEn
      ) {
        enrollment();
      } else if (
        canChooseCareer(registration) &&
        !registration.carrera &&
        !registration.especialidad
      ) {
        let postponed = false;
        try {
          postponed = sessionStorage.getItem(careerKey) === "1";
        } catch {}
        if (!postponed) chooseCareer();
      }
    } else enrollment();
  }
  const careerKey = "cv-carrera-despues:" + user.uid;
  function chooseCareer() {
    const careers = specialties;
    const previous = registration.carrera || registration.especialidad;
    dialog.innerHTML = `<h2 id="profile-title">Elige tu carrera</h2>
      <p>Selecciona tu carrera de bachillerato. Puedes cambiarla desde tu perfil.</p>
      <form class="school-form">
        <label>Carrera<select aria-label="Carrera" name="carrera" required>
          <option value="">Selecciona una carrera</option>
          ${careers.map((name) => `<option>${name}</option>`).join("")}
          <option value="otra">Otra carrera</option>
        </select></label>
        <label hidden>Nombre de la carrera<input name="otra" maxlength="100"></label>
        <p role="status"></p>
        <button class="btn">Guardar carrera</button>
        <button class="cv-text" type="button">Elegir más adelante</button>
      </form>`;
    const form = dialog.querySelector("form");
    const { carrera, otra } = form.elements;
    const status = form.querySelector("[role=status]");
    const later = form.querySelector(".cv-text");
    const submit = form.querySelector(".btn");
    if (previous) {
      carrera.value = careers.includes(previous) ? previous : "otra";
      if (carrera.value === "otra") otra.value = previous;
      later.textContent = "Cancelar";
    }
    carrera.onchange = () => {
      otra.required = carrera.value === "otra";
      otra.parentElement.hidden = !otra.required;
    };
    carrera.onchange();
    dialog.onclose = () => {
      dialog.onclose = null;
      try {
        sessionStorage.setItem(careerKey, "1");
      } catch {}
    };
    later.onclick = () => dialog.close();
    form.onsubmit = async (event) => {
      event.preventDefault();
      const value =
        carrera.value === "otra" ? otra.value.trim() : carrera.value;
      if (!value) {
        status.textContent = "Escribe el nombre de tu carrera.";
        return;
      }
      submit.disabled = later.disabled = true;
      status.textContent = "Guardando…";
      try {
        await updateDoc(doc(db, "registroEscolar", user.uid), {
          carrera: value,
        });
        if (!active()) return;
        registration.carrera = value;
        if (dialog.open && form.isConnected) {
          dialog.onclose = null;
          details();
        }
      } catch {
        status.textContent =
          "No se pudo guardar la carrera. Inténtalo de nuevo.";
        submit.disabled = later.disabled = false;
      }
    };
    show();
    carrera.focus();
  }

  function details() {
    if (!role || !active()) return;
    dialog.innerHTML = `<button class="cv-dismiss" type="button" aria-label="Cerrar perfil">×</button>
      <div class="rank-cover"><button type="button" class="cover-edit" disabled aria-label="Gestionar fondo de perfil"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h4l2-3h6l2 3h4v14H3Z"/><circle cx="12" cy="13" r="4"/></svg>Fondo</button></div>
      <div class="cv-identity">
        <h2 id="profile-title"></h2>
        <p class="cv-email"></p>
        <p class="profile-role"><strong></strong><span></span></p>
      </div>
      <div class="profile-body">
        <section class="profile-received" aria-label="Reacciones del ranking" hidden>
          <h3>Reacciones recibidas</h3>
          <div><span>👍 Me gusta <strong></strong></span><span>👎 No me gusta <strong></strong></span></div>
        </section>
        <div class="profile-study"></div>

      </div>`;
    const identity = dialog.querySelector(".cv-identity");
    editCover(dialog, user.uid);
    const received = dialog.querySelector(".profile-received");
    void getDoc(doc(db, "rankingViva", user.uid, "social", "total")).then(snapshot => {
      const { likes = 0, dislikes = 0 } = snapshot.data() || {};
      const [positive, negative] = received.querySelectorAll("strong");
      positive.textContent = likes;
      negative.textContent = dislikes;
      received.hidden = false;
    }).catch(() => {});
    identity.prepend(avatar(user));
    identity.querySelector("h2").textContent = user.displayName || "Mi cuenta";
    identity.querySelector(".cv-email").textContent = user.email || "";
    paintBadge(identity, badge);
    if (role === "administrador") {
      identity.querySelector(".profile-role").remove();
      identity.insertAdjacentHTML("beforeend", '<a class="btn" href="/admin">Administración escolar</a>');
      dialog.querySelector(".cv-dismiss").onclick = () => dialog.close();
      show();
      return;
    }
    const course = currentGrade(registration);
    const student = role === "estudiante";
    const label = identity.querySelector(".profile-role strong");
    const detail = identity.querySelector(".profile-role span");
    label.textContent = roles[role];
    if (!student) detail.textContent = registration.funcion;
    if (student && course) {
      const letter = registration.paralelos?.[course];
      label.textContent = [course, letter].filter(Boolean).join(" ");
      // Registros antiguos y cambios de año sin paralelo asignado.
      if (!letter) {
        const select = document.createElement("select");
        select.setAttribute("aria-label", "Curso y paralelo");
        select.add(new Option(course, ""));
        select.options[0].disabled = true;
        for (const value of parallels) select.add(new Option(course + " " + value, value));
        select.value = "";
        label.replaceChildren(select);
        const status = document.createElement("small");
        status.setAttribute("role", "status");
        identity.append(status);
        select.onchange = async () => {
          const next = {...registration.paralelos, [course]: select.value};
          select.disabled = true;
          try {
            await updateDoc(doc(db, "registroEscolar", user.uid), {paralelos: next});
            registration.paralelos = next;
            label.textContent = course + " " + next[course];
            status.remove();
          } catch {
            select.value = "";
            select.disabled = false;
            status.textContent = "No se pudo guardar. Inténtalo de nuevo.";
          }
        };
      }
    }
    if (canChooseCareer(registration)) {
      const career = registration.carrera || registration.especialidad;
      detail.textContent = career || "";
      const edit = document.createElement("button");
      edit.className = "cv-text";
      edit.textContent = career ? "Cambiar carrera" : "Elegir carrera";
      edit.onclick = chooseCareer;
      identity.append(edit);
    }
    if (!student && registration.estado !== "aprobado") {
      const status = document.createElement("p");
      status.textContent =
        registration.estado === "rechazado"
          ? "Solicitud docente rechazada"
          : "Solicitud docente en revisión";
      identity.append(status);
    }
    dialog.querySelector(".cv-dismiss").onclick = () => dialog.close();
    if (
      (student && !registration.edadRegistradaEn) ||
      registration.estado === "rechazado"
    ) {
      const edit = document.createElement("button");
      edit.className = "cv-text";
      edit.type = "button";
      edit.textContent = student
        ? "Confirmar edad y curso"
        : "Enviar nueva solicitud";
      edit.onclick = enrollment;
      identity.append(edit);
    }
    if (course !== null)
      void showProgress(dialog.querySelector(".profile-study"));
    show();
    dialog.querySelector(".cv-dismiss").focus();
  }
  async function showProgress(container) {
    try {
      const [catalog, progress] = await Promise.all([
        import("/js/aula-catalogo.mjs?v=menu-editor1"),
        getDocFromServer(doc(db, "progresoAula", user.uid)),
      ]);
      if (!active() || !container.isConnected) return;
      await resumen(
        container,
        user,
        currentGrade(registration),
        progress.data() || {},
        catalog,
      );
    } catch {
      container.textContent = "No se pudo cargar el progreso del Aula.";
    }
  }
  function enterAdmin() {
    role = "administrador";
    registration = {rol:role};
    markRegistered();
    dialog.close();
    resolve(true);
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
      if (admin && !Object.hasOwn(roles, saved)) {
        enterAdmin();
      } else if (Object.hasOwn(roles, saved)) {
        role = saved;
        await completeRegistration();
      } else if (Object.hasOwn(roles, request?.rol)) {
        const selected = request.rol;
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
    course: () => currentGrade(registration),
    avatar: () => avatar(user),
    open: details,
    destroy() {
      unsubscribeBadge();
      resolve(false);
      dialog.close();
      dialog.remove();
    },
  };
}
