import { watchPrivatePanel } from "./panel-privado.js";
import { db } from "/js/firebase-client.js?v=menu-editor1";
import {
  doc,
  setDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { attachPicker } from "/js/media.js?v=menu-editor1";
import { invalidar } from "./cache-publica.js";
import { address, catalog, https, renderArticle, topics } from "./catalogo.js";

const el = (id) => document.getElementById(id);
const form = el("pageForm"),
  destination = el("destination"),
  review = el("review");
const value = (id) => el(id).value.trim();
let active = () => false,
  pending,
  saving = false;
function slug() {
  return value("pageTitle")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-|-$/g, "");
}
function refresh() {
  const creating = !destination.value;
  el("newFields").hidden = !creating;
  el("imageLabel").textContent = creating ? "Portada" : "Imagen";
  el("pageSlug").textContent = slug() ? address("categoria-" + slug()) : "";
  el("hint").textContent = creating
    ? "En la lista de temas, el buscador y el menú principal."
    : "Al final de la categoría seleccionada, después del contenido anterior.";
  el("pageStatus").replaceChildren();
}
function youtube(raw) {
  const url = https(raw);
  if (!url) return "";
  const [, type, id] = url.pathname.split("/");
  let code = "";
  if (url.hostname === "youtu.be") code = type;
  if (
    [
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "music.youtube.com",
    ].includes(url.hostname)
  )
    code =
      type === "watch"
        ? url.searchParams.get("v")
        : ["shorts", "embed", "live"].includes(type)
          ? id
          : "";
  return /^[\w-]{11}$/.test(code) ? code : "";
}
function data() {
  const titulo = value("pageTitle"),
    texto = value("copy"),
    imagenUrl = value("pageImage"),
    alt = value("alt"),
    enlace = value("resource"),
    video = youtube(value("video"));
  if (form.querySelector("input[type=file]:disabled"))
    throw Error("Espera a que termine la subida.");
  if (!titulo || (!destination.value && !slug()))
    throw Error("Escribe un título con letras o números.");
  if (value("video") && !video)
    throw Error("Revisa el enlace del video de YouTube.");
  if ([imagenUrl, enlace].some((v) => v && !https(v)))
    throw Error("Los enlaces deben comenzar con https://");
  if (imagenUrl && !alt)
    throw Error("Describe la imagen para quienes usan lector de pantalla.");
  if (!texto && !imagenUrl && !video && !enlace)
    throw Error("Añade un texto, una imagen, un video o un enlace.");
  const post = {
    titulo,
    texto,
    imagenUrl,
    alt,
    enlace,
    video,
    destino: destination.value,
  };
  if (!post.destino) {
    post.destino = "categoria-" + slug();
    if (
      [...destination.options].some((o) => o.value === post.destino) ||
      Object.hasOwn(topics, slug())
    )
      throw Error(
        "Ya existe esta categoría. Selecciónala o utiliza otro título.",
      );
    post.grupo = value("group");
    // Clave de lectura compatible con las reglas de progreso en Realtime Database.
    post.clave =
      "cv" +
      Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
        String.fromCharCode(97 + (n % 26)),
      ).join("");
  }
  return post;
}
attachPicker(el("pageImage"), "Subir desde el dispositivo");
form.oninput = refresh;
destination.onchange = refresh;
form.onsubmit = (e) => {
  e.preventDefault();
  if (!active() || saving) return;
  try {
    pending = data();
    el("sample").replaceChildren();
    el("result").textContent = "";
    el("reviewTitle").textContent =
      "Vista previa · " + destination.selectedOptions[0].text;
    renderArticle(el("sample"), pending, !!pending.clave);
    review.showModal();
    review.scrollTop = 0;
  } catch (error) {
    el("pageStatus").textContent = error.message;
  }
};
el("back").onclick = () => review.close();
review.oncancel = (e) => {
  if (saving) e.preventDefault();
};
el("publish").onclick = async () => {
  if (!active() || saving || !pending) return;
  const current = active,
    post = pending,
    key = post.destino;
  saving = el("publish").disabled = el("back").disabled = true;
  el("result").textContent = "Publicando…";
  try {
    const ref = post.clave
      ? doc(db, "paginas", key.slice(10))
      : doc(db, "ampliaciones", crypto.randomUUID());
    await setDoc(ref, { ...post, creado: serverTimestamp() });
    invalidar("categorias");
    invalidar("posts/" + key);
    if (!current()) return;
    if (post.clave) destination.add(new Option(post.titulo, key));
    review.close();
    pending = null;
    form.reset();
    el("pageImage").nextElementSibling.querySelector("small").textContent =
      "Al elegirla se guardará como imagen pública.";
    destination.value = key;
    refresh();
    const link = document.createElement("a");
    link.href = address(key);
    link.textContent = "Abrir categoría →";
    el("pageStatus").replaceChildren("Publicado. ", link);
    link.focus();
  } catch {
    if (current())
      el("result").textContent =
        "No se pudo publicar. Comprueba tu conexión, el acceso y que la categoría no esté repetida.";
  } finally {
    saving = el("publish").disabled = el("back").disabled = false;
  }
};
watchPrivatePanel(
  async (current) => {
    active = current;
    for (const [key, title] of Object.entries(topics))
      destination.add(new Option(title, key));
    refresh();
    try {
      const list = await catalog(true);
      if (current())
        for (const d of list) destination.add(new Option(d.titulo, d.destino));
    } catch {
      if (current())
        el("pageStatus").textContent =
          "No se cargaron las categorías nuevas. Recarga la página.";
    }
  },
  () => {
    active = () => false;
    pending = null;
    review.close();
    el("sample").replaceChildren();
    destination.length = 1;
    form.reset();
    refresh();
  },
);
