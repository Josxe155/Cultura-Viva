import { db } from "/js/firebase-client.js?v=docentes1";
import {
  collection, doc, getDocFromServer, getDocs, limit, query, setDoc, updateDoc, where,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const credentials = "credencialesDocentes";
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
  const queues = [
    [credentials, "Solicitudes de verificación"],
    [contributions, "Aportes por publicar"],
  ];
  for (const [name, heading] of queues) {
    const pending = await getDocs(query(collection(db, name), where("estado", "==", "pendiente"), limit(25)));
    if (!active()) return;
    append(root, "h3", heading);
    if (!pending.size) append(root, "p", "Sin solicitudes pendientes.");
    pending.forEach((item) => {
      const data = item.data();
      const reviewingTeacher = name === credentials;
      const node = card(root, reviewingTeacher ? data.institucion : data.titulo,
        reviewingTeacher ? "Comprueba que la fuente institucional identifique a la persona solicitante y confirme su función docente." : data.texto);
      if (reviewingTeacher) {
        append(node, "p", "Cuenta de Google verificada: " + data.correo);
        const link = append(node, "a", "Consultar fuente institucional");
        link.href = data.enlace;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      const actions = append(node, "div", "");
      actions.className = "cv-review-actions";
      const buttons = [
        [append(actions, "button", reviewingTeacher ? "Verificar docente" : "Publicar aporte"), "aprobado"],
        [append(actions, "button", "Rechazar"), "rechazado"],
      ];
      const status = append(node, "p", "");
      status.setAttribute("role", "status");
      for (const [button, estado] of buttons) {
        button.className = "btn";
        button.onclick = async () => {
          buttons.forEach(([control]) => (control.disabled = true));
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
        if (credential?.estado === "pendiente") return;
        append(teacher, "p", "Comparte un enlace público oficial que confirme tu función docente, como un directorio institucional o una credencial verificable. Evita enlaces con datos personales sensibles.");
        formFor(teacher, [
          ["institucion", "Institución", "text", 140],
          ["enlace", "Enlace oficial de verificación", "url", 400],
        ], "Solicitar verificación", (fields) => setDoc(ref, { ...fields, correo: user.email, estado: "pendiente" }), refresh);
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
