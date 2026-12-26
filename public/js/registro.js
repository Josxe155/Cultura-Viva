import { schoolCourses, canChooseCareer, currentGrade } from "/js/cursos-escolares.mjs?v=cursos1";
import { googlePhoto, supportedPhoto } from "/js/google-photo.js?v=perfil-foto1";
import { makeIcon } from "/js/icons.js?v=menu-editor1";
import { db } from "/js/firebase-client.js?v=menu-editor1";
import {
  collection, doc, getDocFromServer, getDocs, limit, query, serverTimestamp, setDoc, startAfter, updateDoc, where,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export const parallels = ["A", "B", "C"];
const school = "Educación en valores y convivencia";

export const specialties = ["Informática", "Mecánica", "Química", "Agropecuaria", "Contabilidad"];

const gradeIcons = {
  Octavo: "grade-eight", Noveno: "grade-nine", Décimo: "grade-ten",
};
const specialtyIcons = {
  Informática: "computing", Mecánica: "mechanics", Química: "chemistry",
  Agropecuaria: "leaf", Contabilidad: "accounting",
};
const staffIcons = [
  [/\b(?:vicerrector\w*|subdirector\w*)\b/, "users"],
  [/\b(?:rector\w*|director\w*|autoridad\w*)\b/, "authority"],
  [/\b(?:inspector\w*|prefect\w*)\b/, "shield"],
  [/\b(?:coordinador\w*|coordinacion)\b/, "layout"],
  [/\b(?:secretari\w*|administrativ\w*)\b/, "text-lines"],
  [/\b(?:dece|psicolog\w*|orientador\w*|bienestar|consejer\w*|enfermer\w*)\b/, "heart-pulse"],
  [/\b(?:informatica|computacion|tecnologia|programacion)\b/, "computing"],
  [/\bmecanica\b/, "mechanics"],
  [/\b(?:quimica|laboratorio|ciencias)\b/, "chemistry"],
  [/\b(?:contabilidad|matematicas|economia)\b/, "accounting"],
  [/\b(?:agropecuari\w*|biologia|agricultura)\b/, "leaf"],
  [/\b(?:lengua|literatura|ingles|idiomas)\b/, "book-open"],
];

function staffIcon(value) {
  const text = (value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return staffIcons.find(([match]) => match.test(text))?.[1] || "teacher";
}

function append(parent, tag, text = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

export async function readRegistration(user) {
  return (await getDocFromServer(doc(db, "registroEscolar", user.uid))).data();
}

export async function syncRegistrationPhoto(user, registration) {
  const foto = googlePhoto(user);
  if (foto && foto !== registration.foto) {
    await updateDoc(doc(db, "registroEscolar", user.uid), { foto });
  }
}

export async function saveRegistration(user, role, fields, previous) {
  const photo = googlePhoto(user) || (supportedPhoto(previous?.foto) ? previous.foto : "");
  let estado = role === "estudiante" ? "activo" : "pendiente";
  if (role === "docente" && !previous) {
    const old = (await getDocFromServer(doc(db, "credencialesDocentes", user.uid))).data();
    if (old?.estado === "aprobado") estado = "aprobado";
  }
  const record = {
    nombreCuenta: user.displayName || user.email, correo: user.email,
    foto: photo, rol: role, estado, ...fields,
  };
  if (role === "estudiante" && fields.edadInicial) {
    record.edadRegistradaEn = serverTimestamp();
  }
  await setDoc(doc(db, "registroEscolar", user.uid), record);
  return record;
}

export function registerSchool(root, user, role, previous, save, cancel, draft = null) {
  const fieldsFrom = previous ?? draft;
  const guest = !user;
  root.innerHTML = `<h2 id="profile-title">Registro escolar</h2><p>${school}</p>
    <p>${guest && role === "estudiante" ? "Puedes explorar sin cuenta. Si luego inicias sesión, estos datos se vincularán a tu registro escolar." : "Tu ficha se comparte con las dos cuentas administradoras."}</p>`;
  const form = append(root, "form");
  form.className = "school-form";
  if (role === "docente") {
    form.innerHTML = `<label>Nombre y apellido<input name="nombre" maxlength="120" autocomplete="name" required></label>
      <label>Asignatura o función en la institución<input name="funcion" maxlength="120" placeholder="Ej. Docente de Lengua y Literatura" required></label>
      <p>${guest ? "Al registrarte, iniciarás sesión con Google. " : ""}El equipo de administración revisará tu solicitud.</p>`;
    form.elements.nombre.value = fieldsFrom?.nombre || user?.displayName || "";
    form.elements.funcion.value = fieldsFrom?.funcion || "";
  } else {
    form.innerHTML = `<label>Curso<select name="curso" aria-label="Curso" required><option value="">Elige tu curso</option>
      ${schoolCourses.map(({name}) => `<option>${name}</option>`).join("")}</select></label>
      <label>Paralelo<select name="paralelo" aria-label="Paralelo" required><option value="">Elige tu paralelo</option>
      ${parallels.map(letter => `<option>${letter}</option>`).join("")}</select></label>
      <label hidden>Carrera de bachillerato<select name="especialidad" aria-label="Carrera de bachillerato"><option value="">Elige tu carrera</option>
      ${specialties.map((name) => `<option>${name}</option>`).join("")}</select></label>`;
    const grade = form.elements.curso;
    const specialty = form.elements.especialidad;
    // Conserva la situación de quienes ya terminaron al confirmar su edad.
    if (previous?.curso === "Bachillerato terminado") {
      grade.parentElement.hidden = true;
      grade.add(new Option(previous.curso, previous.curso));
    }
    const initial = fieldsFrom?.curso;
    grade.value = initial || "";
    const parallel = form.elements.paralelo;
    const groups = {...fieldsFrom?.paralelos};
    parallel.onchange = () => { groups[grade.value] = parallel.value; };
    parallel.parentElement.hidden = grade.parentElement.hidden;
    if (grade.selectedIndex < 0) grade.value = "";
    specialty.value = fieldsFrom?.especialidad || "";
    const updateGrade = () => {
      parallel.disabled = !grade.value || grade.parentElement.hidden;
      parallel.value = groups[grade.value] || "";
      const bachillerato = grade.value.endsWith("Bachillerato");
      specialty.parentElement.hidden = !bachillerato;
      specialty.required = bachillerato;
      if (!bachillerato) specialty.value = "";
    };
    if (previous && !guest) {
      const age = append(form, "label", "Edad actual en años");
      const input = append(age, "input");
      input.type = "number";
      input.name = "edadInicial";
      input.min = 5;
      input.max = 110;
      input.required = true;
      append(form, "p", "Confirma tu edad y curso una sola vez. El curso avanzará al inicio de cada año lectivo de la Costa. La edad queda en tu ficha privada.");
      const confirmation = append(form, "label");
      confirmation.className = "grade-confirm";
      const check = append(confirmation, "input");
      check.type = "checkbox";
      check.required = true;
      confirmation.append("Confirmo que mi edad y curso son correctos.");
      form.oninput = (event) => {
        if (event.target !== check) check.checked = false;
      };
    }
    grade.onchange = updateGrade;
    updateGrade();
  }
  const status = append(form, "p");
  status.setAttribute("role", "status");
  const submit = append(form, "button", role === "docente" ? "Registrarse" : guest ? "Entrar a Cultura Viva" : "Guardar registro");
  submit.className = "btn";
  const back = append(form, "button", guest ? "Volver a la elección" : previous ? "Volver al perfil" : "Cerrar sesión");
  back.type = "button";
  back.className = "cv-text";
  back.onclick = () => cancel(status);
  form.onsubmit = async (event) => {
    event.preventDefault();
    const fields = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
    if (fields.paralelo) {
      fields.paralelos = { ...fieldsFrom?.paralelos, [fields.curso]: fields.paralelo };
      delete fields.paralelo;
    }
    if (fields.edadInicial) {
      fields.edadInicial = Number(fields.edadInicial);
    }
    if (role === "docente" && (!fields.nombre || !fields.funcion)) {
      status.textContent = "Completa tu nombre y función.";
      return;
    }
    if (guest) {
      submit.disabled = back.disabled = true;
      status.textContent = role === "docente" ? "Abriendo Google…" : "";
      try {
        await save({ rol: role, ...fields });
      } catch (error) {
        status.textContent = error.message;
      } finally {
        submit.disabled = back.disabled = false;
      }
      return;
    }
    submit.disabled = true;
    status.textContent = "Guardando…";
    try {
      const record = await saveRegistration(user, role, fields, previous);
      save(record);
    } catch {
      status.textContent = "No se pudo guardar el registro. Revisa tu conexión e inténtalo de nuevo.";
      submit.disabled = false;
    }
  };
}

export function renderRegistry(root, active, { group, email, onReview }) {
  root.replaceChildren();
  for (const [role, title] of [["estudiante", "Estudiantes"], ["docente", "Docentes"]]) {
    if (group && (group === "estudiante") !== (role === "estudiante")) continue;
    const section = append(root, "section");
    section.className = `school-section school-section--${role}`;
    const header = append(section, "div");
    header.className = "school-section-heading";
    const mark = append(header, "span");
    mark.className = "school-section-icon";
    mark.append(makeIcon(role === "estudiante" ? "aula" : "teacher"));
    const heading = append(header, "div");
    append(heading, "h3", title);
    append(heading, "p", role === "estudiante" ? "Cursos y especialidades" : "Funciones y solicitudes de verificación");
    const list = append(section, "div");
    list.className = "school-directory";
    const status = append(section, "p");
    status.setAttribute("role", "status");
    const more = append(section, "button", "Cargar más");
    more.className = "auth-button";
    more.hidden = true;
    let cursor;
    const pageSize = 24;
    async function load() {
      more.disabled = true;
      status.textContent = "Cargando cuentas…";
      try {
        const filters = [where("rol", "==", role), limit(pageSize)];
        if (group && group !== role) filters.push(where("estado", "==", group));
        if (email) filters.push(where("correo", "==", email));
        if (cursor) filters.push(startAfter(cursor));
        const accounts = await getDocs(query(collection(db, "registroEscolar"), ...filters));
        if (!active()) return;
        status.textContent = accounts.size || cursor ? ""
          : group || email ? "No hay coincidencias." : "Aún no hay cuentas con registro escolar.";
        more.textContent = "Cargar más";
        accounts.forEach((item) => {
          const data = item.data();
          const course = currentGrade(data);
          const card = append(list, "article");
          card.className = "school-account";
          const account = append(card, "div");
          account.className = "school-account-heading";
          const name = data.nombreCuenta || data.nombre || "Cuenta registrada";
          const avatar = append(account, "span", name.trim().split(/\s+/).slice(0, 2)
            .map((part) => Array.from(part)[0]).join("").toUpperCase());
          avatar.className = "school-avatar";
          avatar.setAttribute("aria-hidden", "true");
          if (supportedPhoto(data.foto)) {
            const photo = new Image(58, 58);
            photo.alt = "";
            photo.loading = "lazy";
            photo.decoding = "async";
            photo.referrerPolicy = "no-referrer";
            photo.onload = () => photo.classList.add("school-photo-ready");
            photo.onerror = () => photo.remove();
            avatar.append(photo);
            photo.src = data.foto;
          }
          const identity = append(account, "div");
          append(identity, "h4", name);
          append(identity, "p", data.correo || "");
          const details = append(card, "dl");
          details.className = "school-details";
          for (const [label, value, icon] of role === "estudiante"
            ? [["Curso", [course,data.paralelos?.[course]].filter(Boolean).join(" "), gradeIcons[course] || "aula"],
              ["Carrera", canChooseCareer(data) && (data.carrera || data.especialidad),
                specialtyIcons[data.carrera || data.especialidad] || "book-open"]]
            : [["Nombre declarado", data.nombre], ["Función", data.funcion, staffIcon(data.funcion)]]) {
            if (!value) continue;
            const row = append(details, "div");
            append(row, "dt", label);
            const description = append(row, "dd");
            if (icon) {
              const badge = append(description, "span");
              badge.className = "school-detail-icon";
              badge.append(makeIcon(icon));
            }
            append(description, "span", value);
          }
          if (role === "estudiante") return;
          const outcome = append(card, "p");
          outcome.className = "school-review-state";
          const actions = append(card, "div");
          actions.className = "cv-review-actions";
          function review(state) {
            const labels = { pendiente: "Pendiente de revisión", aprobado: "Docente verificado", rechazado: "Solicitud rechazada" };
            outcome.dataset.state = state;
            outcome.textContent = labels[state] || "Estado sin registrar";
            actions.replaceChildren();
            if (state !== "pendiente") return;
            for (const [label, decision] of [["Verificar docente", "aprobado"], ["Rechazar", "rechazado"]]) {
              const button = append(actions, "button", label);
              button.className = "auth-button";
              button.onclick = async () => {
                for (const action of actions.children) action.disabled = true;
                try {
                  await updateDoc(item.ref, { estado: decision });
                  if (active()) review(decision);
                  onReview();
                } catch {
                  if (active()) {
                    outcome.textContent = "No se pudo guardar. Inténtalo de nuevo.";
                    for (const action of actions.children) action.disabled = false;
                  }
                }
              };
            }
          }
          review(data.estado);
        });
        cursor = accounts.docs?.at(-1) || cursor;
        more.hidden = accounts.size !== pageSize;
      } catch {
        status.textContent = "No se pudieron cargar las cuentas.";
        more.hidden = false;
        more.textContent = "Reintentar";
      } finally {
        more.disabled = false;
      }
    }
    more.onclick = load;
    void load();
  }
}
