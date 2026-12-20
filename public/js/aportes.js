import { db } from "/js/firebase-client.js?v=compromisos1";
import {
  collection, doc, getDocFromServer, getDocs, limit, query, setDoc, updateDoc, where,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const credentials = "registroEscolar";
const contributions = "aportesEducativos";
const states = { pendiente: "En revisión", aprobado: "Aprobado", rechazado: "Rechazado" };

function append(parent, tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}

function formFor(parent, fields, action, save, refresh) {
  const form = append(parent, "form", "");
  for (const [name, label, type, maxLength] of fields) {
    const caption = append(form, "label", label);
    const field = append(caption, type === "textarea" ? "textarea" : "input", "");
    if (type !== "textarea") field.type = type;
    else field.rows = 6;
    field.name = name;
    field.maxLength = maxLength;
    field.required = true;
  }
  const button = append(form, "button", action);
  button.className = "btn";
  const status = append(form, "p", "");
  status.setAttribute("role", "status");
  form.onsubmit = async (event) => {
    event.preventDefault();
    const fields = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
    if (Object.values(fields).some((value) => !value)) {
      status.textContent = "Completa todos los campos.";
      return;
    }
    button.disabled = true;
    status.textContent = "Enviando…";
    try {
      await save(fields);
      await refresh();
    } catch {
      status.textContent = "No se pudo enviar. Revisa los datos y vuelve a intentarlo.";
      button.disabled = false;
    }
  };
}

function card(parent, title, body) {
  const node = append(parent, "article", "");
  node.className = "cv-resource";
  append(node, "h4", title);
  append(node, "p", body);
  return node;
}

async function moderation(root, active, refresh) {
  const pending = await getDocs(query(collection(db, contributions), where("estado", "==", "pendiente"), limit(25)));
  if (!active()) return;
  append(root, "h3", "Aportes por publicar");
  if (!pending.size) append(root, "p", "Sin aportes pendientes.");
  pending.forEach((item) => {
    const { titulo, texto } = item.data();
    const node = card(root, titulo, texto);
    const actions = append(node, "div", "");
    actions.className = "cv-review-actions";
    const status = append(node, "p", "");
    status.setAttribute("role", "status");
    for (const [label, estado] of [["Publicar aporte", "aprobado"], ["Rechazar", "rechazado"]]) {
      const button = append(actions, "button", label);
      button.className = "btn";
      button.onclick = async () => {
        for (const control of actions.querySelectorAll("button")) control.disabled = true;
        try {
          await updateDoc(item.ref, { estado });
          await refresh();
        } catch {
          status.textContent = "No se pudo guardar la decisión. Vuelve a cargar la revisión.";
        }
      };
    }
  });
}

export async function renderAportes(root, user, admin, active) {
  let reviewOpen = false;
  const refresh = async () => {
    if (!active()) return;
    root.replaceChildren();
    const tools = append(root, "div", "");
    const library = append(root, "div", "");
    append(library, "h3", "Materiales publicados");
    try {
      const published = await getDocs(query(collection(db, contributions), where("estado", "==", "aprobado"), limit(50)));
      if (!active()) return;
      if (!published.size) append(library, "p", "Todavía no hay aportes publicados.");
      published.forEach((item) => {
        const { titulo, texto } = item.data();
        card(library, titulo, texto);
      });
    } catch {
      append(library, "p", "No se pudieron cargar los materiales.");
    }
    if (!active() || !user) return;
    if (admin) {
      const heading = append(tools, "details", "");
      append(heading, "summary", "Revisión administrativa");
      const queue = append(heading, "div", "");
      const reload = () => {
        queue.replaceChildren();
        return moderation(queue, active, refresh).catch(() => {
          append(queue, "p", "No se pudo cargar la revisión. Cierra y vuelve a abrir este panel.");
        });
      };
      heading.open = reviewOpen;
      heading.ontoggle = () => {
        reviewOpen = heading.open;
        if (heading.open) void reload();
      };
    }
    try {
      const profile = (await getDocFromServer(doc(db, "perfiles", user.uid))).data();
      if (!active() || profile?.rol !== "docente") return;
      const ref = doc(db, credentials, user.uid);
      const credential = (await getDocFromServer(ref)).data();
      if (!active()) return;
      const teacher = append(tools, "div", "");
      teacher.className = "cv-resource";
      append(teacher, "h3", "Espacio docente");
      if (!user.emailVerified) {
        append(teacher, "p", "Verifica el correo de tu cuenta de Google para continuar.");
        return;
      }
      if (credential?.estado !== "aprobado") {
        if (credential) append(teacher, "p", "Verificación · " + states[credential.estado]);
        append(teacher, "p", "Completa o consulta tu solicitud docente desde Perfil.");
        return;
      }
      append(teacher, "p", "Docente verificado. Envía materiales originales para su revisión antes de publicarlos.");
      formFor(teacher, [
        ["titulo", "Título del recurso", "text", 120],
        ["texto", "Material educativo", "textarea", 4000],
      ], "Enviar aporte", (fields) =>
        setDoc(doc(db, contributions, crypto.randomUUID()), { ...fields, autorUid: user.uid, estado: "pendiente" }), refresh);
      const own = await getDocs(query(collection(db, contributions), where("autorUid", "==", user.uid), limit(25)));
      if (!active()) return;
      if (own.size) append(teacher, "h4", "Tus aportes");
      own.forEach((item) => {
        const { titulo, estado } = item.data();
        append(teacher, "p", titulo + " · " + states[estado]);
      });
    } catch {
      append(tools, "p", "No se pudo cargar el espacio docente. Recarga la página para reintentar.");
    }
  };
  await refresh();
}
