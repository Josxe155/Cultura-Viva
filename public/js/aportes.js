import { db } from "/js/firebase-client.js?v=menu-editor1";
import { googleAvatar, supportedPhoto } from "/js/google-photo.js";
import { compressImage } from "/js/media.js?v=aportes1";
import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const contributions = "aportesEducativos";
const states = {
  pendiente: "En revisión",
  aprobado: "Publicado",
  rechazado: "Rechazado",
};

function append(parent, tag, text = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}

function webUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url;
  } catch {}
  return null;
}

function youtubeId(url) {
  if (!url) return null;
  let id;
  if (url.hostname === "youtu.be") id = url.pathname.slice(1);
  if (
    ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)
  ) {
    id =
      url.pathname === "/watch"
        ? url.searchParams.get("v")
        : /^\/(?:shorts|embed|live)\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  }
  return /^[\w-]{11}$/.test(id || "") ? id : null;
}

function link(parent, url, label) {
  const anchor = append(parent, "a", label);
  anchor.href = url.href;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  return anchor;
}

function identity(parent, { nombre, funcion, foto }) {
  const author = append(parent, "div");
  author.className = "cv-aporte-author";
  author.append(googleAvatar(nombre, foto, { lazy: true }));
  const info = append(author, "div");
  append(info, "strong", nombre);
  append(info, "span", funcion);
}

function card(parent, data) {
  const node = append(parent, "article");
  node.className = "cv-resource cv-aporte-card";
  append(node, "h3", data.titulo);
  if (data.nombre && data.funcion) identity(node, data);
  else append(node, "p", "Aporte anterior sin ficha pública de autor.");
  if (data.texto) append(node, "p", data.texto);
  if (/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(data.imagen || "")) {
    const image = append(node, "img");
    image.className = "cv-aporte-image";
    image.alt = data.imagenAlt || "";
    image.loading = "lazy";
    image.src = data.imagen;
  }
  const video = webUrl(data.video);
  if (video) {
    const id = youtubeId(video);
    if (id) {
      const frame = append(node, "iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + id;
      frame.title = "Video de " + data.titulo;
      frame.loading = "lazy";
      frame.allowFullscreen = true;
    }
  }
  const resource = webUrl(data.enlace);
  if (resource)
    link(append(node, "p"), resource, "Abrir recurso en " + resource.hostname);
  return node;
}

function formFor(parent, author, user, refresh, active) {
  identity(parent, author);
  append(
    parent,
    "p",
    "Tu nombre, foto de Google y asignatura o profesión serán públicos al aprobarse el aporte.",
  );
  const form = append(parent, "form");
  for (const [name, label, type, maxLength, required] of [
    ["titulo", "Título del aporte", "text", 120, true],
    ["texto", "Descripción o material escrito", "textarea", 4000],
    ["imagen", "Subir imagen JPG, PNG o WebP (hasta 8 MB)", "file"],
    ["imagenAlt", "Descripción de la imagen", "text", 180],
    ["video", "Enlace de YouTube", "url", 2048],
    ["enlace", "Enlace HTTPS a un documento u otro recurso", "url", 2048],
  ]) {
    const caption = append(form, "label", label);
    const field = append(caption, type === "textarea" ? "textarea" : "input");
    if (type !== "textarea") field.type = type;
    else field.rows = 5;
    if (type === "file") field.accept = "image/jpeg,image/png,image/webp";
    if (maxLength) field.maxLength = maxLength;
    field.name = name;
    field.required = !!required;
    if (name === "imagenAlt") caption.hidden = true;
  }
  const imageField = form.elements.namedItem("imagen");
  const altField = form.elements.namedItem("imagenAlt");
  imageField.onchange = () => {
    form.querySelector(".vista-imagen")?.remove();
    const hasImage = !!imageField.files.length;
    if (hasImage) {
      const preview = new Image();
      preview.className = "vista-imagen";
      preview.alt = "Vista previa de tu imagen";
      preview.style.cssText =
        "max-width:100%;max-height:240px;border-radius:14px";
      preview.onload = preview.onerror = () => URL.revokeObjectURL(preview.src);
      preview.src = URL.createObjectURL(imageField.files[0]);
      imageField.parentElement.after(preview);
    }
    altField.closest("label").hidden = !hasImage;
    altField.required = hasImage;
  };
  const button = append(form, "button", "Enviar a revisión");
  button.className = "btn";
  const status = append(form, "p");
  status.setAttribute("role", "status");
  let submission = doc(db, contributions, crypto.randomUUID());
  form.onsubmit = async (event) => {
    event.preventDefault();
    const fields = new FormData(form);
    const title = fields.get("titulo").trim();
    const text = fields.get("texto").trim();
    const alt = fields.get("imagenAlt").trim();
    const videoInput = fields.get("video").trim();
    const videoId = youtubeId(webUrl(videoInput));
    if (videoInput && !videoId) {
      status.textContent = "Pega el enlace de un video de YouTube.";
      return;
    }
    const video = videoId ? "https://www.youtube.com/watch?v=" + videoId : "";
    const resource = fields.get("enlace").trim();
    const file = imageField.files[0];
    if (!title || !(text || file || video || resource) || (file && !alt)) {
      status.textContent =
        "Escribe un título, agrega al menos un material y describe la imagen si adjuntas una.";
      return;
    }
    if (resource && !webUrl(resource)) {
      status.textContent = "Usa enlaces HTTPS completos y sin credenciales.";
      return;
    }
    button.disabled = true;
    status.textContent = "Enviando…";
    let imagen = "";
    if (file) {
      try {
        imagen = (await compressImage(file, 450000)).data;
      } catch (error) {
        status.textContent = error.message;
        button.disabled = false;
        return;
      }
    }
    if (!active()) return;
    try {
      await setDoc(submission, {
        ...author,
        autorUid: user.uid,
        titulo: title,
        texto: text,
        imagen,
        imagenAlt: file ? alt : "",
        video,
        enlace: resource,
        creadoEn: serverTimestamp(),
        estado: "pendiente",
      });
      submission = doc(db, contributions, crypto.randomUUID());
    } catch {
      status.textContent = "No se pudo enviar el aporte. Inténtalo de nuevo.";
      button.disabled = false;
      return;
    }
    if (active()) await refresh("Aporte enviado a revisión.");
  };
}

async function moderation(root, active, refresh) {
  root.replaceChildren();
  const applications = await getDocs(
    query(
      collection(db, "solicitudesDocentes"),
      where("estado", "==", "pendiente"),
      limit(20),
    ),
  );
  if (!active()) return;
  applications.forEach((item) => {
    const data = item.data(),
      box = append(root, "article");
    append(box, "h3", "Solicitud docente · " + data.nombre);
    append(box, "p", data.funcion + " · " + data.correo);
    for (const [name, estado] of [
      ["Verificar docente", "aprobado"],
      ["Rechazar solicitud", "rechazado"],
    ]) {
      const btn = append(box, "button", name);
      btn.className = "btn";
      btn.onclick = async () => {
        box.inert = true;
        try {
          await updateDoc(item.ref, { estado });
          await refresh("Solicitud actualizada.");
        } catch {
          box.inert = false;
          append(box, "p", "No se pudo actualizar. Inténtalo de nuevo.");
        }
      };
    }
  });
  const pending = await getDocs(
    query(
      collection(db, contributions),
      where("estado", "==", "pendiente"),
      limit(15),
    ),
  );
  if (!active()) return;
  if (!pending.size) append(root, "p", "Sin aportes pendientes.");
  pending.forEach((item) => {
    const data = item.data();
    const node = card(root, data);
    const actions = append(node, "div");
    actions.className = "cv-review-actions";
    const status = append(node, "p");
    status.setAttribute("role", "status");
    const decisions = [["Rechazar", "rechazado"]];
    if (data.creadoEn) decisions.unshift(["Publicar aporte", "aprobado"]);
    for (const [label, estado] of decisions) {
      const button = append(actions, "button", label);
      button.className = "btn";
      button.onclick = async () => {
        const controls = actions.querySelectorAll("button");
        controls.forEach((control) => {
          control.disabled = true;
        });
        try {
          await updateDoc(item.ref, { estado });
        } catch {
          status.textContent =
            "No se pudo guardar la decisión. Inténtalo de nuevo.";
          controls.forEach((control) => {
            control.disabled = false;
          });
          return;
        }
        await refresh(
          estado === "aprobado" ? "Aporte publicado." : "Aporte rechazado.",
        );
      };
    }
  });
}

async function libraryFor(parent, active) {
  append(parent, "h2", "Materiales publicados");
  const cards = append(parent, "div");
  cards.className = "cv-aporte-grid";
  const status = append(parent, "p", "Cargando materiales…");
  status.setAttribute("role", "status");
  const more = append(parent, "button", "Ver más aportes");
  more.className = "btn";
  more.hidden = true;
  let cursor;
  const load = async () => {
    more.disabled = true;
    try {
      const constraints = [
        where("estado", "==", "aprobado"),
        orderBy("creadoEn", "desc"),
        limit(9),
      ];
      if (cursor) constraints.push(startAfter(cursor));
      const page = await getDocs(
        query(collection(db, contributions), ...constraints),
      );
      if (!active()) return;
      status.textContent =
        !cursor && !page.size ? "Todavía no hay aportes publicados." : "";
      page.forEach((item) => card(cards, item.data()));
      cursor = page.docs?.at(-1) || cursor;
      more.hidden = page.size !== 9;
      more.textContent = "Ver más aportes";
    } catch {
      status.textContent = "No se pudieron cargar los materiales.";
      more.hidden = false;
      more.textContent = "Reintentar";
    } finally {
      more.disabled = false;
    }
  };
  more.onclick = load;
  await load();
}

export async function renderAportes(root, user, admin, active) {
  let reviewOpen = location.hash === "#revision";
  const refresh = async (message = "") => {
    if (!active()) return;
    root.replaceChildren();
    if (message) append(root, "p", message).setAttribute("role", "status");
    const tools = append(root, "div");
    void libraryFor(append(root, "section"), active);
    if (!user) {
      const prompt = append(
        tools,
        "button",
        "Iniciar sesión con Google para aportar",
      );
      prompt.className = "btn";
      prompt.onclick = () => document.querySelector(".nav-login")?.click();
      return;
    }
    if (admin) {
      const review = append(tools, "details");
      review.id = "revision";
      append(review, "summary", "Revisión administrativa");
      const queue = append(review, "div");
      review.ontoggle = () => {
        reviewOpen = review.open;
        if (review.open)
          void moderation(queue, active, refresh).catch(() => {
            queue.replaceChildren();
            append(
              queue,
              "p",
              "No se pudo cargar la revisión. Cierra y vuelve a abrir este panel.",
            );
          });
      };
      review.open = reviewOpen;
    }
    try {
      let credential = (
        await getDocFromServer(doc(db, "registroEscolar", user.uid))
      ).data();
      if (!active()) return;
      if (credential?.rol !== "docente") {
        const ref = doc(db, "solicitudesDocentes", user.uid);
        credential = (await getDocFromServer(ref)).data();
        if (!active()) return;
        if (credential?.estado === "pendiente") {
          append(
            tools,
            "p",
            "Tu solicitud está en revisión. Cuando se apruebe, podrás aportar desde aquí.",
          );
          return;
        }
        if (credential?.estado !== "aprobado") {
          const section = append(tools, "details");
          append(
            section,
            "summary",
            "¿Eres docente? Solicita acceso para publicar",
          );
          append(
            section,
            "p",
            credential
              ? "Solicitud rechazada. Revisa tus datos y vuelve a enviarla."
              : "El equipo verificará tu nombre, correo y asignatura. Conservarás tu perfil actual.",
          );
          const form = append(section, "form");
          form.className = "school-form";
          form.innerHTML =
            '<label>Nombre y apellido<input name="nombre" required maxlength="120"></label><label>Asignatura o profesión<input name="funcion" required maxlength="120"></label><button class="btn">Solicitar verificación</button><p role="status"></p>';
          form.elements.nombre.value = user.displayName || "";
          form.onsubmit = async (e) => {
            e.preventDefault();
            const nombre = form.elements.nombre.value.trim(),
              funcion = form.elements.funcion.value.trim();
            if (!nombre || !funcion) return;
            form.inert = true;
            try {
              await setDoc(ref, {
                nombre,
                funcion,
                correo: user.email,
                estado: "pendiente",
              });
              await refresh("Solicitud enviada.");
            } catch {
              form.inert = false;
              form.lastChild.textContent =
                "No se pudo enviar la solicitud. Revisa tu conexión.";
            }
          };
          return;
        }
      }
      const teacher = append(tools, "section");
      teacher.className = "cv-resource";
      append(teacher, "h2", "Compartir un aporte");
      if (!user.emailVerified || credential.estado !== "aprobado") {
        append(
          teacher,
          "p",
          "Tu registro requiere aprobación. Revisa el estado en Perfil y vuelve a abrir esta sección cuando se apruebe.",
        );
        return;
      }
      const { claims } = await user.getIdTokenResult();
      if (!active()) return;
      formFor(
        teacher,
        {
          nombre: credential.nombre,
          funcion: credential.funcion,
          foto: supportedPhoto(claims.picture) ? claims.picture : "",
        },
        user,
        refresh,
        active,
      );
      const own = await getDocs(
        query(
          collection(db, contributions),
          where("autorUid", "==", user.uid),
          limit(15),
        ),
      );
      if (!active() || !own.size) return;
      const history = append(teacher, "details");
      append(history, "summary", "Tus aportes y su estado");
      own.forEach((item) => {
        const { titulo, estado } = item.data();
        append(history, "p", titulo + " · " + states[estado]);
      });
    } catch {
      if (active())
        append(
          tools,
          "p",
          "No se pudo cargar el espacio docente. Recarga la página para reintentar.",
        );
    }
  };
  await refresh();
}
