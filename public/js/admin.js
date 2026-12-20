import { attachPicker } from "/js/media.js?v=compromisos1";
import { db } from "/js/firebase-client.js?v=compromisos1";
import { renderRegistry } from "/js/registro.js?v=compromisos1";
import { watchSession } from "/js/session.js?v=compromisos1";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const panel = document.querySelector("#adminPanel");
const denied = document.querySelector("#adminDenied");
const navigation = document.querySelector("#siteNav");
const hamburger = document.querySelector("#hamb");
const hamburgerUse = hamburger?.querySelector("use");
let editingSlug = "";
let manualSlug = false;
document
  .querySelector("#pageSlug")
  .addEventListener("input", (event) => (manualSlug = !!event.target.value));
document.querySelector("#openPage").onclick = async () => {
  const slug = document.querySelector("#pageSlug").value.trim();
  const status = document.querySelector("#pageStatus");
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) {
    status.textContent = "Escribe la dirección corta de la página.";
    return;
  }
  try {
    const page = await getDoc(doc(db, "paginas", slug));
    if (page.exists()) fillForm(slug, page.data());
    else status.textContent = "No se encontró una página con esa dirección.";
  } catch {
    status.textContent = "No se pudo consultar la página.";
  }
};

const blockList = document.querySelector("#pageBlocks");

const iconNames = { "/": "home", "/admin.html": "settings" };
navigation?.querySelectorAll("a").forEach((link) => {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.classList.add("nav-icon");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute(
    "href",
    `/assets/icons.svg#${iconNames[new URL(link.href, location.href).pathname] || "book-open"}`,
  );
  icon.appendChild(use);
  const label = link.textContent.trim();
  link.replaceChildren(icon, document.createTextNode(label));
});

function setNavigationOpen(open) {
  navigation?.classList.toggle("open", open);
  hamburger?.setAttribute("aria-expanded", String(open));
  hamburger?.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  hamburgerUse?.setAttribute(
    "href",
    `/assets/icons.svg#${open ? "close" : "menu"}`,
  );
}

if (hamburger && navigation)
  hamburger.addEventListener("click", () =>
    setNavigationOpen(!navigation.classList.contains("open")),
  );
document.addEventListener("click", (event) => {
  if (
    !navigation?.classList.contains("open") ||
    navigation.contains(event.target) ||
    hamburger?.contains(event.target)
  )
    return;
  setNavigationOpen(false);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setNavigationOpen(false);
});
watchSession(
  () => {
    document.querySelector("#adminHeading").hidden = true;
    panel.hidden = true;
    denied.hidden = true;
  },
  async (user, admin, active) => {
    if (!admin) {
      denied.querySelector(".callout").textContent = user
        ? "Esta cuenta no tiene permisos de edición. Para cambiar de cuenta, cierra sesión y elige otra cuenta de Google."
        : "Para abrir el panel, inicia sesión con una cuenta de Google autorizada.";
      denied.hidden = false;
      panel.hidden = true;
      return;
    }
    denied.hidden = true;
    document.querySelector("#adminHeading").hidden = false;
    panel.hidden = false;
    try {
      await renderRegistry(document.querySelector("#registry"), active);
    } catch (error) {
      console.error(error);
      document.querySelector("#pageStatus").textContent =
        "No se pudo leer Firestore. Verifica el proyecto y las reglas.";
    }
  },
);

function addBlock(type, data = {}) {
  if (blockList.children.length >= 30) return;
  const row = document.createElement("article");
  row.className = "block-editor-row";
  row.dataset.blockType = type;
  const heading = document.createElement("strong");
  heading.textContent = type === "imagen" ? "Imagen HTTPS" : "Texto";
  const controls = document.createElement("div");
  controls.className = "row-actions";
  const up = document.createElement("button");
  up.type = "button";
  up.className = "auth-button";
  up.textContent = "Subir";
  up.addEventListener("click", () => {
    if (row.previousElementSibling)
      blockList.insertBefore(row, row.previousElementSibling);
  });
  const down = document.createElement("button");
  down.type = "button";
  down.className = "auth-button";
  down.textContent = "Bajar";
  down.addEventListener("click", () => {
    if (row.nextElementSibling)
      blockList.insertBefore(row.nextElementSibling, row);
  });
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "danger-button";
  remove.textContent = "Quitar";
  remove.addEventListener("click", () => row.remove());
  controls.append(up, down, remove);
  row.append(heading, controls);
  if (type === "imagen") {
    const url = document.createElement("input");
    url.type = "url";
    url.placeholder = "https://...";
    url.value = data.url || "";
    url.setAttribute("aria-label", "URL de imagen HTTPS");
    const alt = document.createElement("input");
    alt.type = "text";
    alt.maxLength = 160;
    alt.placeholder = "Descripción de la imagen";
    alt.value = data.alt || "";
    alt.setAttribute("aria-label", "Descripción de la imagen");
    row.append(url, alt);
    attachPicker(url, "Subir imagen del bloque");
  } else {
    const text = document.createElement("textarea");
    text.rows = 4;
    text.maxLength = 3000;
    text.placeholder = "Escribe el texto de este bloque";
    text.value = data.texto || "";
    text.setAttribute("aria-label", "Texto del bloque");
    row.append(text);
  }
  blockList.appendChild(row);
}

function readBlocks() {
  return [...blockList.children]
    .map((row) => {
      if (row.dataset.blockType === "imagen")
        return {
          tipo: "imagen",
          url: row.querySelector("input[type='url']").value.trim(),
          alt: row.querySelector("input[type='text']").value.trim(),
        };
      return {
        tipo: "texto",
        texto: row.querySelector("textarea").value.trim(),
      };
    })
    .filter((block) => (block.tipo === "imagen" ? block.url : !!block.texto));
}

function fillForm(slug, page) {
  editingSlug = slug;
  document.querySelector("#pageSlug").value = slug;
  document.querySelector("#pageSlug").readOnly = true;
  document.querySelector("#pageTitle").value = page.titulo || "";
  document.querySelector("#pageDescription").value = page.descripcion || "";
  document.querySelector("#pageImage").value = page.imagenUrl || "";
  blockList.replaceChildren();
  (page.bloques || []).forEach((block) =>
    addBlock(block.tipo === "imagen" ? "imagen" : "texto", block),
  );
  document.querySelector("#pagePublished").checked = page.publicada === true;
  document.querySelector("#formHeading").textContent = "Editar página";
  document.querySelector("#savePage").textContent = "Guardar cambios";
  document.querySelector("#cancelEdit").hidden = false;
  window.scrollTo({
    top: document.querySelector("#pageForm").offsetTop - 100,
    behavior: "smooth",
  });
}

function resetForm() {
  editingSlug = "";
  manualSlug = false;
  document.querySelector("#pageForm").reset();
  document.querySelector("#pageSlug").readOnly = false;
  blockList.replaceChildren();
  document.querySelector("#formHeading").textContent = "Crear página";
  document.querySelector("#savePage").textContent = "Crear página";
  document.querySelector("#cancelEdit").hidden = true;
  document.querySelector("#pageStatus").textContent = "";
}

document.querySelector("#cancelEdit").addEventListener("click", resetForm);
document
  .querySelector("#addTextBlock")
  .addEventListener("click", () => addBlock("texto"));
document
  .querySelector("#addImageBlock")
  .addEventListener("click", () => addBlock("imagen"));
document.querySelector("#pageTitle").addEventListener("input", (event) => {
  const slugInput = document.querySelector("#pageSlug");
  if (editingSlug || manualSlug) return;
  slugInput.value = event.target.value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
});

document
  .querySelector("#pageForm")
  .addEventListener("submit", async (event) => {
    event.preventDefault();
    const status = document.querySelector("#pageStatus");
    const submit = document.querySelector("#savePage");
    submit.disabled = true;
    try {
      if (document.querySelector(".cv-upload input:disabled"))
        throw Error("Espera a que termine la subida.");
      const slug =
        editingSlug || document.querySelector("#pageSlug").value.trim();
      const imageUrl = document.querySelector("#pageImage").value.trim();
      if (imageUrl && new URL(imageUrl).protocol !== "https:")
        throw new Error("La imagen debe usar HTTPS.");
      if (!editingSlug && (await getDoc(doc(db, "paginas", slug))).exists())
        throw new Error("Ya existe una página con esa dirección.");
      const body = readBlocks();
      if (
        body.some(
          (block) =>
            block.tipo === "imagen" && new URL(block.url).protocol !== "https:",
        )
      )
        throw new Error("Todas las imágenes deben usar HTTPS.");
      await setDoc(
        doc(db, "paginas", slug),
        {
          slug,
          titulo: document.querySelector("#pageTitle").value.trim(),
          descripcion: document.querySelector("#pageDescription").value.trim(),
          imagenUrl: imageUrl,
          bloques: body,
          publicada: document.querySelector("#pagePublished").checked,
          actualizadoEn: serverTimestamp(),
        },
        { merge: true },
      );
      resetForm();
      status.textContent = "Página guardada en Firestore.";
      status.className = "status success";

    } catch (error) {
      console.error(error);
      status.textContent = error.message || "No se pudo guardar la página.";
      status.className = "status error";
    } finally {
      submit.disabled = false;
    }
  });

attachPicker(document.querySelector("#pageImage"), "Subir portada");
