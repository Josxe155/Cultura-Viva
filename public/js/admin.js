import { attachPicker } from "/js/media.js";
import {
  auth,
  authErrorMessage,
  db,
  isAdmin,
  redirectResult,
  signInWithGoogle,
} from "/js/firebase-client.js";
import {
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const panel = document.querySelector("#adminPanel");
const denied = document.querySelector("#adminDenied");
const headerActions = document.querySelector(".header-actions");
const navigation = document.querySelector("#siteNav");
const hamburger = document.querySelector("#hamb");
const hamburgerUse = hamburger?.querySelector("use");
let editingSlug = "";
let manualSlug = false;
document
  .querySelector("#pageSlug")
  .addEventListener("input", (event) => (manualSlug = !!event.target.value));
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
  hamburgerUse?.setAttribute(
    "href",
    `/assets/icons.svg#${open ? "close" : "menu"}`,
  );
}

function showAuthError(error) {
  let message = navigation.querySelector("[data-auth-error]");
  if (!message) {
    message = document.createElement("p");
    message.dataset.authError = "true";
    message.className = "auth-error-menu";
    message.setAttribute("role", "alert");
    navigation.appendChild(message);
  }
  message.textContent = authErrorMessage(error);
}
redirectResult.catch(showAuthError);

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

function renderAuth(user) {
  headerActions?.remove();
  navigation
    .querySelectorAll(".nav-auth,.auth-error-menu")
    .forEach((element) => element.remove());
  const account = document.createElement("div");
  account.className = "nav-auth";
  if (user) {
    const logout = document.createElement("button");
    logout.type = "button";
    logout.className = "nav-login";
    logout.append(makeIcon("logout"), document.createTextNode("Cerrar sesión"));
    logout.addEventListener("click", () => signOut(auth));
    account.appendChild(logout);
  } else {
    const login = document.createElement("button");
    login.type = "button";
    login.className = "nav-login";
    login.append(makeIcon("login"), document.createTextNode("Iniciar sesión"));
    login.addEventListener("click", () =>
      signInWithGoogle().catch(showAuthError),
    );
    account.appendChild(login);
  }
  navigation.appendChild(account);
}

function makeIcon(name) {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.classList.add("nav-icon");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `/assets/icons.svg#${name}`);
  icon.appendChild(use);
  return icon;
}

onAuthStateChanged(auth, async (user) => {
  renderAuth(user);
  let admin = false;
  try {
    admin = await isAdmin(user);
  } catch (error) {
    console.error("No se pudo verificar adminConfig/admins:", error);
  }
  if (!admin) {
    denied.hidden = false;
    panel.hidden = true;
    return;
  }
  denied.hidden = true;
  panel.hidden = false;
  try {
    await loadDashboard();
  } catch (error) {
    console.error(error);
    document.querySelector("#pageStatus").textContent =
      "No se pudo leer Firestore. Verifica el proyecto y las reglas.";
  }
});

async function loadDashboard() {
  const [visits, users] = await Promise.all([
    getDocs(collection(db, "visitas")),
    getDocs(collection(db, "usuarios")),
  ]);
  document.querySelector("#uniqueVisitors").textContent = visits.size;
  document.querySelector("#pledgeCount").textContent = users.size;
  await Promise.all([loadPages(), loadPledges()]);
}

async function loadPages() {
  const snapshots = await getDocs(collection(db, "paginas"));
  const list = document.querySelector("#pageList");
  list.replaceChildren();
  snapshots.forEach((snapshot) => {
    const page = snapshot.data();
    const row = document.createElement("article");
    row.className = "admin-row";
    const details = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = page.titulo || "Sin título";
    const link = document.createElement("a");
    link.href = `/pagina.html?slug=${encodeURIComponent(snapshot.id)}`;
    link.textContent = `Abrir /pagina.html?slug=${snapshot.id}`;
    link.className = "admin-page-link";
    const status = document.createElement("small");
    status.textContent = page.publicada ? "Publicada" : "Borrador";
    details.append(
      title,
      document.createElement("br"),
      link,
      document.createElement("br"),
      status,
    );
    const actions = document.createElement("div");
    actions.className = "row-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "auth-button";
    edit.textContent = "Editar";
    edit.addEventListener("click", () => fillForm(snapshot.id, page));
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "auth-button";
    toggle.textContent = page.publicada ? "Ocultar" : "Publicar";
    toggle.addEventListener("click", async () => {
      await updateDoc(doc(db, "paginas", snapshot.id), {
        publicada: !page.publicada,
        actualizadoEn: serverTimestamp(),
      });
      await loadPages();
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "danger-button";
    remove.textContent = "Eliminar";
    remove.addEventListener("click", async () => {
      if (confirm(`¿Eliminar la página “${page.titulo}”?`)) {
        await deleteDoc(doc(db, "paginas", snapshot.id));
        await loadPages();
      }
    });
    actions.append(edit, toggle, remove);
    row.append(details, actions);
    list.appendChild(row);
  });
}

async function loadPledges() {
  const snapshots = await getDocs(collection(db, "usuarios"));
  const list = document.querySelector("#pledgeList");
  list.replaceChildren();
  snapshots.forEach((snapshot) => {
    const pledge = snapshot.data();
    const row = document.createElement("article");
    row.className = "admin-row";
    const details = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = pledge.nombre || "Sin nombre";
    const text = document.createElement("p");
    text.textContent = pledge.compromiso || "";
    details.append(name, text);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "danger-button";
    remove.textContent = "Eliminar";
    remove.addEventListener("click", async () => {
      await deleteDoc(doc(db, "usuarios", snapshot.id));
      await loadDashboard();
    });
    row.append(details, remove);
    list.appendChild(row);
  });
}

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
      await loadPages();
    } catch (error) {
      console.error(error);
      status.textContent = error.message || "No se pudo guardar la página.";
      status.className = "status error";
    } finally {
      submit.disabled = false;
    }
  });

attachPicker(document.querySelector("#pageImage"), "Subir portada");
