import { staffIcon, styleStaffIcon } from "./profesiones.mjs";
import { makeIcon } from "/js/icons.js?v=menu-editor1";
import { paintBadge } from "./distintivos.js";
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

function identity(parent, { nombre, funcion, foto, distintivo }) {
  const author = append(parent, "div");
  author.className = "cv-aporte-author";
  author.append(googleAvatar(nombre, foto, { lazy: true }));
  const info = append(author, "div");
  const line = append(info, "div");
  line.className = "cv-author-name";
  append(line, "strong", nombre);
  paintBadge(line, distintivo);
  const mark = line.querySelector(".cv-admin-badge");
  if (mark) {
    mark.title = mark.textContent;
    mark.setAttribute("aria-label", mark.title);
    mark.setAttribute("role", "img");
  }
  if (distintivo !== "creador" && funcion) {
    const subject = append(info, "span", funcion);
    subject.className = "cv-subject";
    const icon = staffIcon(funcion);
    const symbol = makeIcon(icon);
    styleStaffIcon(symbol, icon, funcion);
    subject.prepend(symbol);
  }
}

function card(parent, data) {
  const node = append(parent, "article");
  node.className = "cv-resource cv-aporte-card";
  append(node, "h3", data.titulo);
  if (data.nombre && (data.funcion || data.distintivo === "creador")) identity(node, data);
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
    author.distintivo === "creador"
      ? "Al aprobarse el aporte se mostrarán tu nombre, tu foto y el distintivo de Creador."
      : "Al aprobarse el aporte se mostrarán tu nombre, tu foto y tu asignatura o profesión.",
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

export async function moderation(root, active, refresh) {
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

async function libraryFor(parent, actions, active) {
  const search = append(actions,"input");
  search.type="search";
  search.hidden=true;
  search.placeholder="Buscar materiales…";
  search.setAttribute("aria-label","Buscar materiales");
  const cards = append(parent, "div");
  const empty = append(parent,"p");
  const normalize = s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  search.oninput=()=>{
    const term=normalize(search.value.trim());
    for(const card of cards.children) card.hidden=!normalize(card.textContent).includes(term);
    empty.textContent=term && !cards.querySelector("article:not([hidden])") ? "No hay coincidencias entre estos materiales." : "";
  };
  cards.className = "cv-aporte-grid";
  const status = append(parent, "p", "Cargando materiales…");
  status.className="library-empty";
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
        !cursor && !page.size ? "Las primeras guías, imágenes y recomendaciones aparecerán aquí cuando el equipo escolar las apruebe." : "";
      page.forEach((item) => card(cards, item.data()));
      search.hidden=!cards.childElementCount;
      search.oninput();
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

export async function renderAportes(root, user, active) {

  const refresh = async (message = "") => {
    if (!active()) return;
    root.replaceChildren();
    if (message) append(root, "p", message).setAttribute("role", "status");
    const heading = append(root, "div");
    heading.className = "cv-library-heading";
    append(heading, "h2", "Materiales publicados");
    const actions = append(heading, "div");
    actions.className = "cv-library-actions";
    const tools = append(root, "div");
    void libraryFor(append(root, "section"), actions, active);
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
    try {
      if (!user.emailVerified) return;
      const [registration, permit] = await Promise.all([
        getDocFromServer(doc(db, "registroEscolar", user.uid)),
        getDocFromServer(doc(db, "autoresAportes", user.uid)),
      ]);
      const invitation = permit.data();
      const invited = invitation?.estado === "aprobado" && invitation.email === user.email;
      let credential = invited ? invitation : registration.data();
      if (!active()) return;
      if (!invited && credential?.rol !== "docente") {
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
        if (credential?.estado !== "aprobado") return;
      }
      const teacher = append(tools, "section");


      if (credential.estado !== "aprobado") {
        append(
          teacher,
          "p",
          "Tu registro requiere aprobación. Revisa el estado en Perfil y vuelve a abrir esta sección cuando se apruebe.",
        );
        return;
      }
      const [{ claims }, badge] = await Promise.all([
        user.getIdTokenResult(),
        getDocFromServer(doc(db, "distintivos", user.uid)),
      ]);
      const distintivo = badge.data()?.tipo;
      if (!active()) return;
      const create = append(actions, "button", "+ Agregar aporte");
      create.type = "button";
      create.className = "btn";
      const composer = append(teacher,"div");
      composer.className = "cv-resource";
      composer.id="nuevoAporte";
      composer.hidden=true;
      create.setAttribute("aria-controls", composer.id);
      create.setAttribute("aria-expanded","false");
      create.onclick=()=>{
        composer.hidden=!composer.hidden;
        create.textContent=composer.hidden ? "+ Agregar aporte" : "Cerrar formulario";
        create.setAttribute("aria-expanded",String(!composer.hidden));
        if (!composer.hidden) composer.querySelector("input").focus();
      };
      formFor(
        composer,
        {
          nombre: credential.nombre,
          funcion: invited || distintivo === "creador" ? "" : credential.funcion,
          ...(distintivo ? { distintivo } : {}),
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
      history.className = "cv-author-history";
      const summary = append(history, "summary");
      append(summary, "span", "Tus aportes y su estado");
      const count = append(summary, "span", String(own.size));
      count.className = "cv-author-count";
      count.setAttribute("aria-label", own.size === 1 ? "1 aporte" : own.size + " aportes");
      const icon = makeIcon("book-open");
      icon.setAttribute("aria-hidden", "true");
      summary.prepend(icon);
      const list = append(history, "ul");
      own.forEach((item) => {
        const { titulo, estado } = item.data();
        const entry = append(list, "li");
        append(entry, "strong", titulo);
        const badge = append(entry, "span", states[estado] || "Estado pendiente");
        badge.className = "cv-author-state";
        badge.dataset.state = estado;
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
