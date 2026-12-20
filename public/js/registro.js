import { db } from "/js/firebase-client.js?v=compromisos1";
import {
  collection, doc, getDocFromServer, getDocs, limit, query, setDoc, startAfter, updateDoc, where,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const school = "Unidad Educativa Marcabelí";
const grades = ["Octavo", "Noveno", "Décimo", "Primero de Bachillerato", "Segundo de Bachillerato", "Tercero de Bachillerato"];
const specialties = ["Informática", "Mecánica", "Química", "Agropecuaria", "Contabilidad"];

function append(parent, tag, text = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

export async function readRegistration(user) {
  return (await getDocFromServer(doc(db, "registroEscolar", user.uid))).data();
}

export async function saveRegistration(user, role, fields, previous) {
  const photo = user.photoURL?.length <= 600 && /^https:\/\/lh[0-9]+\.googleusercontent\.com\//.test(user.photoURL || "") ? user.photoURL : "";
  let estado = role === "estudiante" ? "activo" : "pendiente";
  if (role === "docente" && !previous) {
    const old = (await getDocFromServer(doc(db, "credencialesDocentes", user.uid))).data();
    if (old?.estado === "aprobado") estado = "aprobado";
  }
  const record = {
    nombreCuenta: user.displayName || user.email, correo: user.email,
    foto: photo, rol: role, estado, ...fields,
  };
  await setDoc(doc(db, "registroEscolar", user.uid), record);
  return record;
}

export function registerSchool(root, user, role, previous, save, cancel, draft = null) {
  const fieldsFrom = previous ?? draft;
  const guest = !user;
  root.innerHTML = `<h2 id="profile-title">Registro escolar</h2><p>${school}</p>
    <p>${guest ? "Puedes explorar sin cuenta. Si luego inicias sesión con Google, estos datos se vincularán a tu registro escolar." : "Tu ficha se comparte con las dos cuentas administradoras."}</p>`;
  const form = append(root, "form");
  form.className = "school-form";
  if (role === "docente") {
    form.innerHTML = `<label>Nombre y apellido<input name="nombre" maxlength="120" autocomplete="name" required></label>
      <label>Función en la institución<input name="funcion" maxlength="120" placeholder="Ej. Docente de Ciencias Naturales" required></label>
      ${guest ? "" : "<p>El equipo administrador revisará tu solicitud.</p>"}`;
    form.elements.nombre.value = fieldsFrom?.nombre || user?.displayName || "";
    form.elements.funcion.value = fieldsFrom?.funcion || "";
  } else {
    form.innerHTML = `<label>Curso<select name="curso" aria-label="Curso" required><option value="">Elige tu curso</option>
      ${grades.map((grade) => `<option>${grade}</option>`).join("")}</select></label>
      <label hidden>Especialidad<select name="especialidad" aria-label="Especialidad"><option value="">Elige tu especialidad</option>
      ${specialties.map((name) => `<option>${name}</option>`).join("")}</select></label>`;
    const grade = form.elements.curso;
    const specialty = form.elements.especialidad;
    grade.value = fieldsFrom?.curso || "";
    specialty.value = fieldsFrom?.especialidad || "";
    const updateGrade = () => {
      const bachillerato = grade.value.endsWith("Bachillerato");
      specialty.parentElement.hidden = !bachillerato;
      specialty.required = bachillerato;
      if (!bachillerato) specialty.value = "";
    };
    grade.onchange = updateGrade;
    updateGrade();
  }
  const status = append(form, "p");
  status.setAttribute("role", "status");
  const submit = append(form, "button", guest ? "Entrar a Cultura Viva" : role === "docente" ? "Enviar a revisión" : "Guardar registro");
  submit.className = "btn";
  const back = append(form, "button", guest ? "Volver a la elección" : previous ? "Volver al perfil" : "Cerrar sesión");
  back.type = "button";
  back.className = "cv-text";
  back.onclick = () => cancel(status);
  form.onsubmit = async (event) => {
    event.preventDefault();
    const fields = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
    if (role === "docente" && (!fields.nombre || !fields.funcion)) {
      status.textContent = "Completa tu nombre y función.";
      return;
    }
    if (guest) {
      save({ rol: role, ...fields });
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

export function renderRegistry(root, active) {
  root.replaceChildren();
  for (const [role, title] of [["estudiante", "Estudiantes"], ["docente", "Docentes"]]) {
    const section = append(root, "section");
    append(section, "h3", title);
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
        if (cursor) filters.push(startAfter(cursor));
        const accounts = await getDocs(query(collection(db, "registroEscolar"), ...filters));
        if (!active()) return;
        status.textContent = accounts.size || cursor ? "" : "Aún no hay cuentas con registro escolar.";
        accounts.forEach((item) => {
          const data = item.data();
          const card = append(list, "article");
          card.className = "school-account";
          const avatar = append(card, "span", (data.nombreCuenta || "?").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase());
          avatar.className = "school-avatar";
          if (/^https:\/\/lh[0-9]+\.googleusercontent\.com\//.test(data.foto || "")) {
            const photo = new Image();
            photo.alt = "";
            photo.loading = "lazy";
            photo.referrerPolicy = "no-referrer";
            photo.onload = () => avatar.replaceChildren(photo);
            photo.src = data.foto;
          }
          const info = append(card, "div");
          append(info, "strong", data.nombreCuenta);
          append(info, "small", data.correo);
          if (role === "estudiante") {
            append(info, "p", [data.curso, data.especialidad].filter(Boolean).join(" · "));
            return;
          }
          append(info, "p", data.nombre + " · " + data.funcion);
          const outcome = append(info, "p");
          const actions = append(info, "div");
          actions.className = "cv-review-actions";
          function review(state) {
            const labels = { pendiente: "Pendiente de revisión", aprobado: "Docente verificado", rechazado: "Solicitud rechazada" };
            outcome.textContent = labels[state];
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
                } catch {
                  outcome.textContent = "No se pudo guardar. Recarga la lista para reintentar.";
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
