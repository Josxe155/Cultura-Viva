import {
  attachPicker,
  picker,
  hydrateMedia,
  layoutSource,
} from "/js/media.js?v=aula1";
import { setupAssistant, topicReply } from "/js/assistant.js?v=aula1";
import purify from "/vendor/purify.js";
import { db } from "/js/firebase-client.js?v=aula1";
import { watchSession } from "/js/session.js?v=aula1";
import {
  collection,
  writeBatch,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const nav = document.querySelector("#siteNav");
const hamburger = document.querySelector("#hamb");
const academicLinks = [
  ["Invierno", "/invierno.html", "cloud-rain"],
  ["Prevención adolescente", "/embarazo.html", "heart-pulse"],
  ["Navidad", "/navidad.html", "gift"],
  ["Pirotecnia", "/pirotecnia.html", "fire-off"],
  ["Áreas públicas", "/areas.html", "school"],
];
const navIcons = {
  "/": "home",
  "/valores.html": "heart-handshake",
  "/uniforme.html": "backpack",
  "/festividades.html": "party",
  "/reciclaje.html": "recycle",
  "/convivencia.html": "users",
  "/recursos.html": "book-open",
  "/invierno.html": "cloud-rain",
  "/embarazo.html": "heart-pulse",
  "/navidad.html": "gift",
  "/pirotecnia.html": "fire-off",
  "/areas.html": "school",
  "/contacto.html": "mail",
  "/admin.html": "settings",
};
function makeIcon(name, className = "icon-svg") {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.classList.add(className);
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `/assets/icons.svg#${name}`);
  icon.appendChild(use);
  return icon;
}
function decorateNavigation() {
  nav?.querySelectorAll("a").forEach((link) => {
    if (link.dataset.iconDecorated) return;
    const label = link.textContent.trim();
    const iconName =
      navIcons[new URL(link.href, location.href).pathname] || "book-open";
    link.replaceChildren(makeIcon(iconName, "nav-icon"));
    const text = document.createElement("span");
    text.textContent = label;
    link.appendChild(text);
    link.dataset.iconDecorated = "true";
  });
}
academicLinks.forEach(([label, href, icon]) => {
  if (nav && !nav.querySelector(`a[href="${href}"]`)) {
    const link = document.createElement("a");
    link.href = href;
    link.append(makeIcon(icon, "nav-icon"), document.createTextNode(label));
    nav.appendChild(link);
  }
});
decorateNavigation();
const pictogramIcons = new Map([
  ["🌳", "leaf"],
  ["🌧️", "cloud-rain"],
  ["🌦️", "cloud-rain"],
  ["⛰", "mountain"],
  ["⛰️", "mountain"],
  ["🏠", "home"],
  ["🏡", "home"],
  ["🩺", "heart-pulse"],
  ["📚", "book-open"],
  ["🤝", "heart-handshake"],
  ["🛡", "shield"],
  ["🛡️", "shield"],
  ["☎", "phone"],
  ["☎️", "phone"],
  ["🍲", "utensils"],
  ["🗑", "trash"],
  ["🗑️", "trash"],
  ["🎄", "gift"],
  ["🎁", "gift"],
  ["🚫", "fire-off"],
  ["🔥", "fire-off"],
  ["👂", "ear"],
  ["🐾", "paw"],
  ["🏫", "school"],
  ["🚧", "barrier"],
  ["🧹", "broom"],
  ["🌎", "globe"],
  ["⚡", "zap"],
  ["♟", "backpack"],
  ["♡", "heart"],
  ["✓", "check"],
  ["◇", "diamond"],
  ["♧", "leaf"],
  ["☼", "sparkles"],
  ["⚖", "scale"],
  ["♻", "recycle"],
  ["♻️", "recycle"],
  ["✦", "sparkles"],
]);
document.querySelectorAll(".icon,.icon-card").forEach((element) => {
  const symbol = pictogramIcons.get(element.textContent.trim());
  if (symbol) element.replaceChildren(makeIcon(symbol, "content-icon"));
});
document.querySelectorAll(".eyebrow").forEach((element) => {
  const content = element.textContent.trim();
  const match = [...pictogramIcons].find(([glyph]) =>
    content.startsWith(glyph),
  );
  if (match) {
    const text = document.createElement("span");
    text.textContent = content.slice(match[0].length).trim();
    element.replaceChildren(makeIcon(match[1], "eyebrow-icon"), text);
  }
});
const hamburgerUse = hamburger?.querySelector("use");
function setNavigationOpen(open) {
  nav?.classList.toggle("open", open);
  hamburger?.setAttribute("aria-expanded", String(open));
  hamburger?.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  hamburgerUse?.setAttribute(
    "href",
    `/assets/icons.svg#${open ? "close" : "menu"}`,
  );
}
if (hamburger && nav)
  hamburger.addEventListener("click", () =>
    setNavigationOpen(!nav.classList.contains("open")),
  );
nav?.addEventListener("click", (event) => {
  if (event.target.closest("a")) setNavigationOpen(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setNavigationOpen(false);
});
document.addEventListener("click", (event) => {
  if (
    !nav?.classList.contains("open") ||
    nav.contains(event.target) ||
    hamburger?.contains(event.target)
  )
    return;
  setNavigationOpen(false);
});
document
  .querySelectorAll("[data-year]")
  .forEach((node) => (node.textContent = new Date().getFullYear()));

const route =
  location.pathname.replace(/\.html$/, "").replace(/\/$/, "") || "/";
const pageSlug = new URLSearchParams(location.search).get("slug") || "";
const isDynamicPage = route === "/pagina";
const pageId = isDynamicPage
  ? `pagina-${pageSlug}`
  : `estatica-${(route === "/index" ? "/" : route).replace(/[^a-zA-Z0-9-]/g, "-")}`;
let pageReady = !isDynamicPage;
let disposeEditor;
const cleanMarkup = (html) =>
  purify.sanitize(html, {
    ADD_TAGS: ["use"],
    FORBID_TAGS: [
      "style",
      "form",
      "iframe",
      "object",
      "embed",
      "foreignObject",
    ],
    FORBID_ATTR: ["data-cv-edit-key", "data-cv-edit-zone"],
  });
let pageOverrides = { textos: {}, imagenes: {}, estilos: {} };
let globalOverrides = { textos: {}, imagenes: {}, estilos: {} };
let editorKeys = [];

async function recordVisit(user) {
  const visitRef = doc(db, "visitas", user.uid);
  const snapshot = await getDoc(visitRef);
  const now = serverTimestamp();
  if (snapshot.exists())
    await setDoc(visitRef, { ultimaVisitaEn: now }, { merge: true });
  else await setDoc(visitRef, { primeraVisitaEn: now, ultimaVisitaEn: now });
}

async function addManagedPages() {
  if (!nav) return;
  try {
    const pages = await getDocs(
      query(collection(db, "paginas"), where("publicada", "==", true)),
    );
    pages.forEach((snapshot) => {
      const page = snapshot.data();
      if (
        [...nav.querySelectorAll("[data-managed-slug]")].some(
          (link) => link.dataset.managedSlug === page.slug,
        )
      )
        return;
      const link = document.createElement("a");
      link.href = `/pagina.html?slug=${encodeURIComponent(page.slug)}`;
      link.textContent = page.titulo;
      link.dataset.managedSlug = page.slug;
      nav.appendChild(link);
    });
    decorateNavigation();
  } catch (error) {
    console.warn("No se pudieron cargar las páginas adicionales:", error);
  }
}

function appendTextBlock(container, tag, text, className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  container.appendChild(element);
  return element;
}

async function renderDynamicPage(admin, active) {
  const main = document.querySelector("main");
  if (!main || !isDynamicPage) return;
  pageReady = false;
  main.replaceChildren();
  appendTextBlock(main, "h1", "Página no disponible", "wrap");
  if (!/^[a-z0-9-]{1,60}$/.test(pageSlug)) return;
  try {
    const snapshot = await getDoc(doc(db, "paginas", pageSlug));
    if (!active()) return;
    if (!snapshot.exists() || (!snapshot.data().publicada && !admin)) {
      main.replaceChildren();
      appendTextBlock(main, "h1", "Página no disponible", "wrap");
      return;
    }
    const page = snapshot.data();
    document.title = `${page.titulo} | Cultura Viva`;
    main.replaceChildren();
    const hero = document.createElement("section");
    hero.className = "page-hero";
    const wrap = document.createElement("div");
    wrap.className = "wrap";
    appendTextBlock(wrap, "p", "CULTURA VIVA", "eyebrow");
    appendTextBlock(wrap, "h1", page.titulo);
    appendTextBlock(wrap, "p", page.descripcion || "");
    hero.appendChild(wrap);
    main.appendChild(hero);
    const content = document.createElement("section");
    content.className = "section wrap dynamic-content";
    if (page.imagenUrl) {
      const image = document.createElement("img");
      image.src = page.imagenUrl;
      image.alt = page.titulo;
      image.className = "dynamic-image";
      content.appendChild(image);
    }
    (Array.isArray(page.bloques) ? page.bloques : []).forEach((block) => {
      if (block.tipo === "titulo")
        appendTextBlock(content, "h2", block.texto || "");
      else if (block.tipo === "imagen" && safeImageUrl(block.url)) {
        const image = document.createElement("img");
        image.src = block.url;
        image.alt = block.alt || "";
        image.className = "dynamic-image";
        content.appendChild(image);
      } else appendTextBlock(content, "p", block.texto || "");
    });
    main.appendChild(content);
    pageReady = true;
  } catch (error) {
    console.error("No se pudo cargar la página:", error);
  }
}

function safeImageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

function zoneFor(element) {
  if (
    element.closest(
      ".header-actions,.visual-editor,#siteNav,.nav-auth,.quick-links,.hamb,.gjs-shell",
    )
  )
    return null;
  const root = element.closest("header,footer,main");
  if (!root) return null;
  const zone =
    root.tagName.toLowerCase() === "main" ? "main" : root.tagName.toLowerCase();
  const indexes = [];
  let current = element;
  while (current && current !== root) {
    const parent = current.parentElement;
    if (!parent) return null;
    indexes.unshift(Array.prototype.indexOf.call(parent.children, current));
    current = parent;
  }
  return { zone, key: `${zone}:${indexes.join(".")}` };
}

function collectEditableElements() {
  const candidates = document.querySelectorAll("header *,footer *,main *");
  editorKeys = [];
  candidates.forEach((element) => {
    const zone = zoneFor(element);
    if (!zone) return;
    const hasText =
      element.children.length === 0 &&
      element.textContent.trim() &&
      !/^(SCRIPT|STYLE|NOSCRIPT|INPUT|TEXTAREA|SELECT|BUTTON)$/.test(
        element.tagName,
      );
    if (hasText || element.tagName === "IMG") {
      element.dataset.cvEditKey = zone.key;
      element.dataset.cvEditZone = zone.zone;
      editorKeys.push(element);
    }
  });
}

function mergedOverrides(name) {
  return { ...globalOverrides[name], ...pageOverrides[name] };
}

async function loadOverrides(active) {
  pageOverrides = { textos: {}, imagenes: {}, estilos: {} };
  const [globalSnapshot, pageSnapshot] = await Promise.all([
    getDoc(doc(db, "siteConfig", "global")),
    pageReady ? getDoc(doc(db, "ediciones", pageId)) : { exists: () => false },
  ]);
  if (!active()) return;
  if (globalSnapshot.exists())
    globalOverrides = { ...globalOverrides, ...globalSnapshot.data() };
  if (pageSnapshot.exists())
    pageOverrides = { ...pageOverrides, ...pageSnapshot.data() };
  if (globalSnapshot.exists()) {
    const config = globalOverrides;
    for (const key of ["logoUrl", "faviconUrl"]) {
      if (/^https:\/\/ibb\.co\//i.test(config[key])) config[key] = "";
    }
    if (safeImageUrl(config.logoUrl))
      document
        .querySelectorAll(".brand img")
        .forEach((image) => (image.src = config.logoUrl));
    if (safeImageUrl(config.faviconUrl)) {
      let favicon = document.querySelector("link[rel='icon']");
      if (favicon) favicon.href = config.faviconUrl;
    }
  }
  if (
    pageSnapshot.exists() &&
    pageSnapshot.data().gjsHtml?.trim() &&
    (!document.querySelector("main form") ||
      document.querySelector("#pledgeForm"))
  ) {
    const main = document.querySelector("#pledgeForm")
      ? document.querySelector(".page-hero .wrap")
      : document.querySelector("main");
    const html = pageOverrides.gjsHtml;
    const template = document.createElement("template");
    template.innerHTML = cleanMarkup(html);
    // La portada antigua solo guardaba la cabecera dentro de un body.
    if (
      pageId === "estatica--" &&
      html.startsWith("<body>") &&
      template.content.childElementCount === 1 &&
      template.content.firstElementChild.matches(".hero") &&
      main.firstElementChild?.matches(".hero")
    ) {
      main.firstElementChild.replaceWith(template.content);
    } else if (template.content.childElementCount) {
      main.replaceChildren(template.content);
    }
    applyGrapesCss(pageId, pageSnapshot.data().gjsCss || "");
  }
  if (
    pageSnapshot.exists() &&
    !pageSnapshot.data().gjsHtml &&
    Array.isArray(pageSnapshot.data().bloques)
  ) {
    const destination =
      document.querySelector("main .section.wrap") ||
      document.querySelector("main");
    pageSnapshot.data().bloques.forEach((block, index) => {
      if (destination.querySelector(`[data-editor-block-index="${index}"]`))
        return;
      let element;
      if (block.tipo === "imagen") {
        element = document.createElement("img");
        element.src = block.url;
        element.alt = block.texto || "Imagen";
        element.className = "dynamic-image";
      } else if (block.tipo === "tarjeta") {
        element = document.createElement("article");
        element.className = "card editor-new-card editor-new-block";
        const title = document.createElement("h3");
        title.textContent = block.texto || "";
        const copy = document.createElement("p");
        copy.textContent = block.detalle || "";
        element.append(title, copy);
      } else {
        element = document.createElement(block.tag || "p");
        element.textContent = block.texto || "";
        element.className = block.clase || "";
      }
      applyStyle(element, block.estilo);
      element.classList.add("editor-new-block");
      element.dataset.editorBlockIndex = String(index);
      if (destination && element && !element.isConnected)
        destination.appendChild(element);
    });
  }
  const visualLayout = !!pageOverrides.gjsHtml;
  const hiddenKeys =
    pageSnapshot.exists() && Array.isArray(pageSnapshot.data().ocultos)
      ? pageSnapshot.data().ocultos
      : [];
  collectEditableElements();
  editorKeys.forEach((element) => {
    if (!visualLayout && hiddenKeys.includes(element.dataset.cvEditKey))
      element.remove();
  });
  const texts = mergedOverrides("textos"),
    images = mergedOverrides("imagenes"),
    styles = mergedOverrides("estilos");
  editorKeys.forEach((element) => {
    if (visualLayout && element.dataset.cvEditZone === "main") return;
    const key = element.dataset.cvEditKey;
    if (Object.hasOwn(texts, key)) element.textContent = texts[key];
    if (
      element.tagName === "IMG" &&
      !element.closest(".brand") &&
      safeImageUrl(images[key])
    )
      element.src = images[key];
    applyStyle(element, styles[key]);
  });
}

function applyStyle(element, style = {}) {
  if (!style) return;
  if (/^#[0-9a-f]{6}$/i.test(style.color || ""))
    element.style.color = style.color;
  if (/^#[0-9a-f]{6}$/i.test(style.backgroundColor || ""))
    element.style.backgroundColor = style.backgroundColor;
  const size = Number(style.fontSize);
  if (Number.isFinite(size) && size >= 10 && size <= 64)
    element.style.fontSize = `${size}px`;
}

let grapesLoadPromise;
function loadGrapesJS() {
  if (!grapesLoadPromise) {
    const load = (element) =>
      new Promise((resolve, reject) => {
        element.onload = resolve;
        element.onerror = () => {
          element.remove();
          reject(new Error("No se pudo cargar GrapesJS"));
        };
        document.head.append(element);
      });
    const css = Object.assign(document.createElement("link"), {
      rel: "stylesheet",
      href: "/vendor/grapes.min.css",
    });
    const js = Object.assign(document.createElement("script"), {
      src: "/vendor/grapes.min.js",
    });
    grapesLoadPromise = Promise.all([
      load(css),
      load(js),
      import("/vendor/es.js"),
    ])
      .then(([, , locale]) => ({ grapes: window.grapesjs, es: locale.default }))
      .catch((error) => {
        grapesLoadPromise = null;
        throw error;
      });
  }
  return grapesLoadPromise;
}

function setupTopics() {
  const section = document.querySelector("main .site-card")?.closest("section");
  if (!section) return;
  section.id = "temas";
  const link = document.querySelector(".hero .btn");
  if (
    link?.textContent.trim() === "Explorar la página →" &&
    link.pathname === "/valores.html"
  ) {
    link.href = "#temas";
    link.textContent = "Explorar los temas →";
  }
  if (section.querySelector(".topic-controls")) return;
  const topics = {
    Todos: [],
    Escuela: ["valores", "uniforme", "convivencia", "recursos"],
    Cultura: ["festividades", "navidad"],
    Ambiente: ["areas", "reciclaje", "invierno"],
    Prevención: ["embarazo", "pirotecnia", "invierno"],
  };
  const group = document.createElement("div");
  group.className = "topic-controls";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Filtrar temas");
  const cards = [...section.querySelectorAll(".site-card")];
  for (const [label, routes] of Object.entries(topics)) {
    const match = (card) =>
      routes.includes(
        card.querySelector("a")?.pathname.replace(/^\/|\.html$/g, ""),
      );
    if (routes.length && !cards.some(match)) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-pressed", String(!routes.length));
    button.onclick = () => {
      for (const item of group.children)
        item.setAttribute("aria-pressed", String(item === button));
      cards.forEach((card) => (card.hidden = !!routes.length && !match(card)));
    };
    group.append(button);
  }
  section.querySelector(".grid")?.before(group);
}
setupTopics();
function buildEditor(designReady) {
  const main = document.querySelector("#pledgeForm")
    ? document.querySelector(".page-hero .wrap")
    : document.querySelector("main");
  if (!main || main.querySelector("form")) return;
  const launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "visual-edit-toggle";
  launcher.appendChild(makeIcon("pencil", "editor-fab-icon"));
  launcher.title = "Abrir editor visual";
  launcher.setAttribute("aria-label", "Abrir editor visual");
  document.body.appendChild(launcher);
  const editLink = document.createElement("button");
  editLink.type = "button";
  editLink.className = "edit-page";
  editLink.append(
    makeIcon("pencil", "nav-icon"),
    document.createTextNode("Editar esta página"),
  );
  editLink.addEventListener("click", openEditor);
  nav?.prepend(editLink);
  const shell = document.createElement("section");
  shell.className = "gjs-shell";
  shell.hidden = true;
  shell.setAttribute("role", "dialog");
  shell.setAttribute("aria-modal", "true");
  shell.setAttribute("aria-label", "Editor visual GrapesJS");
  shell.innerHTML = `<header class="cv-toolbar"><button type="button" class="gjs-close" aria-label="Cerrar editor"><svg><use href="/assets/icons.svg#close"></use></svg></button><strong>Editor visual</strong><button type="button" data-undo aria-label="Deshacer" title="Deshacer">↶</button><button type="button" data-redo aria-label="Rehacer" title="Rehacer">↷</button><div class="gjs-devices"><button type="button" data-device="Desktop">Escritorio</button><button type="button" data-device="Tablet">Tablet</button><button type="button" data-device="Mobile portrait">Móvil</button></div><button type="button" class="btn" data-gjs-save>Guardar</button></header><div class="gjs-workspace"><aside class="gjs-sidebar"><div class="editor-tabs"><button type="button" class="active" data-side-tab="blocks">Insertar</button><button type="button" data-side-tab="styles">Estilo</button><button type="button" data-side-tab="brand">Marca</button></div><div class="gjs-sidebar-section" data-side-panel="blocks"><div id="gjs-blocks"></div></div><div class="gjs-sidebar-section" data-side-panel="styles" hidden><div id="gjs-styles"></div></div><div class="gjs-sidebar-section" data-side-panel="brand" hidden><label>URL HTTPS del logo<input type="url" data-brand-logo placeholder="https://..." inputmode="url"></label><label>URL HTTPS del favicon<input type="url" data-brand-favicon placeholder="https://..." inputmode="url"></label><p class="gjs-hint">Puedes elegir un archivo o usar una dirección HTTPS.</p></div><p class="gjs-hint">Doble clic en un texto para editarlo. Toca un bloque para añadirlo o arrástralo al lienzo. Para cambiar una imagen, selecciónala antes de subir otra.</p></aside><div id="gjs-canvas"></div></div><p class="gjs-status" data-gjs-status role="status"></p>`;
  document.body.appendChild(shell);
  let editor = null;
  attachPicker(shell.querySelector("[data-brand-logo]"), "Subir logo");
  attachPicker(shell.querySelector("[data-brand-favicon]"), "Subir favicon");
  shell.querySelector("#gjs-blocks").before(
    picker("Subir imagen", (url) => {
      if (!editor || !shell.isConnected) return;
      const selected = editor.getSelected();
      if (selected?.is("image")) selected.set("src", url);
      else
        editor.addComponents({
          type: "image",
          src: url,
          attributes: { alt: "Imagen educativa" },
          style: { "max-width": "100%", height: "auto" },
        });
      requestAnimationFrame(() => hydrateMedia(editor.Canvas.getDocument()));
    }),
  );
  function isolateEditor(open) {
    document
      .querySelectorAll(
        "body>header,body>main,body>footer,.chat-launch,.chat-panel,.visual-edit-toggle",
      )
      .forEach((node) => (node.inert = open));
  }
  disposeEditor = () => {
    isolateEditor(false);
    window.removeEventListener("resize", fitLauncher);
    editor?.destroy();
    shell.remove();
    launcher.remove();
    editLink.remove();
    document.body.classList.remove("gjs-open");
  };
  const save = shell.querySelector("[data-gjs-save]");
  save.disabled = true;
  const status = shell.querySelector("[data-gjs-status]");
  shell.querySelector("[data-device]").classList.add("active");

  shell.addEventListener("keydown", (event) => {
    if (event.key === "Escape") shell.querySelector(".gjs-close").click();
  });
  let drag = null,
    suppressClick = false;
  function fitLauncher() {
    if (!launcher.style.left) return;
    launcher.style.left =
      Math.min(parseFloat(launcher.style.left), Math.max(0, innerWidth - 56)) +
      "px";
    launcher.style.top =
      Math.min(parseFloat(launcher.style.top), Math.max(0, innerHeight - 56)) +
      "px";
  }
  window.addEventListener("resize", fitLauncher);
  try {
    const saved = JSON.parse(
      localStorage.getItem("cultura-viva-editor-position") || "null",
    );
    if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
      launcher.style.left = `${Math.max(0, Math.min(innerWidth - 56, saved.x))}px`;
      launcher.style.top = `${Math.max(0, Math.min(innerHeight - 56, saved.y))}px`;
      launcher.style.right = "auto";
      launcher.style.bottom = "auto";
    }
  } catch {}
  launcher.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    drag = {
      x: event.clientX,
      y: event.clientY,
      left: launcher.getBoundingClientRect().left,
      top: launcher.getBoundingClientRect().top,
      moved: false,
    };
    launcher.setPointerCapture(event.pointerId);
  });
  launcher.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x,
      dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 7) return;
    drag.moved = true;
    const x = Math.max(
        0,
        Math.min(innerWidth - launcher.offsetWidth, drag.left + dx),
      ),
      y = Math.max(
        0,
        Math.min(innerHeight - launcher.offsetHeight, drag.top + dy),
      );
    launcher.style.left = `${x}px`;
    launcher.style.top = `${y}px`;
    launcher.style.right = "auto";
    launcher.style.bottom = "auto";
  });
  launcher.addEventListener("pointerup", () => {
    if (!drag) return;
    if (drag.moved) {
      try {
        localStorage.setItem(
          "cultura-viva-editor-position",
          JSON.stringify({
            x: parseFloat(launcher.style.left),
            y: parseFloat(launcher.style.top),
          }),
        );
      } catch {}
      suppressClick = true;
    }
    drag = null;
  });
  launcher.addEventListener("pointercancel", () => {
    drag = null;
  });
  launcher.addEventListener("click", (event) => {
    if (!suppressClick || event.detail === 0) openEditor();
    suppressClick = false;
  });
  const close = shell.querySelector(".gjs-close");
  shell.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      save.click();
    }
  });
  const positionReset = document.createElement("button");
  positionReset.type = "button";
  positionReset.className = "reset-pencil";
  positionReset.textContent = "Restablecer posición del lápiz";
  positionReset.onclick = () => {
    launcher.removeAttribute("style");
    try {
      localStorage.removeItem("cultura-viva-editor-position");
    } catch {}
  };
  shell.querySelector('[data-side-panel="brand"]').append(positionReset);
  async function openEditor() {
    if (!shell.hidden || !shell.isConnected || !signedInUser) return;
    shell.hidden = false;
    isolateEditor(true);
    close.focus();
    setNavigationOpen(false);
    document.body.classList.add("gjs-open");
    try {
      status.textContent = "Cargando editor…";
      const [{ grapes, es }, loaded] = await Promise.all([
        loadGrapesJS(),
        designReady,
      ]);
      if (!loaded) {
        status.textContent =
          "No se pudo leer el diseño. Recarga antes de editar para proteger tus cambios.";
        return;
      }
      if (!shell.isConnected) return;
      if (!editor) {
        const saved = pageOverrides,
          brand = globalOverrides;
        shell.querySelector("[data-brand-logo]").value = brand.logoUrl || "";
        shell.querySelector("[data-brand-favicon]").value =
          brand.faviconUrl || "";
        editor = grapes.init({
          container: "#gjs-canvas",
          height: "100%",
          width: "auto",
          fromElement: false,
          storageManager: false,
          allowScripts: false,
          assetManager: { upload: false },
          components: cleanMarkup(layoutSource(main.innerHTML)),
          panels: { defaults: [] },
          i18n: { detectLocale: false, locale: "es", messages: { es } },
          showOffsets: false,
          noticeOnUnload: true,
          cssIcons: "",
          style: saved.gjsCss || "",
          canvas: {
            styles: ["/css/styles.css?v=aula1", "/css/theme.css?v=aula1"],
          },
          blockManager: { appendTo: "#gjs-blocks" },
          styleManager: { appendTo: "#gjs-styles" },
          deviceManager: {
            devices: [
              { name: "Desktop", width: "" },
              { name: "Tablet", width: "768px", widthMedia: "992px" },
              { name: "Mobile portrait", width: "375px", widthMedia: "575px" },
            ],
          },
        });
        editor.BlockManager.add("cv-title", {
          label: "Título",
          category: "Contenido",
          content: "<h2>Nuevo título</h2>",
        });
        editor.BlockManager.add("cv-text", {
          label: "Texto",
          category: "Contenido",
          content: "<p>Escribe aquí tu texto.</p>",
        });
        editor.BlockManager.add("cv-image", {
          label: "Imagen",
          category: "Contenido",
          content: { type: "image" },
        });
        editor.BlockManager.add("cv-card", {
          label: "Tarjeta",
          category: "Diseño",
          content:
            '<article class="card"><h3>Título de tarjeta</h3><p>Texto de la tarjeta.</p></article>',
        });
        editor.BlockManager.add("cv-columns", {
          label: "Dos columnas",
          category: "Diseño",
          content:
            '<section class="split"><div><h2>Columna uno</h2><p>Contenido</p></div><div><h2>Columna dos</h2><p>Contenido</p></div></section>',
        });
        editor.on("update", () => {
          if (!save.disabled) status.textContent = "Cambios sin guardar";
        });
        editor.on("load", () => {
          const frameDoc = editor.Canvas.getDocument();
          hydrateMedia(frameDoc);
          editor.Canvas.getFrameEl().title = "Contenido editable";
          frameDoc.addEventListener("keydown", (event) => {
            if (
              (event.ctrlKey || event.metaKey) &&
              event.key.toLowerCase() === "s"
            ) {
              event.preventDefault();
              event.target.blur?.();
              save.click();
            }
            if (event.key === "Escape" && !event.target.isContentEditable)
              close.click();
          });
          shell.querySelectorAll(".gjs-block").forEach((block) => {
            block.tabIndex = 0;
            block.setAttribute("role", "button");
            block.addEventListener("keydown", (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                block.click();
              }
            });
          });
        });
        editor.on("component:mount", (component) => {
          if (component.is("image")) hydrateMedia(editor.Canvas.getDocument());
        });
        editor.BlockManager.getAll().forEach((block) => {
          block.set("onClick", () => {
            const [added] = editor.addComponents(block.get("content"));
            if (added) editor.select(added);
          });
        });
      }
      status.textContent = "";
      save.disabled = false;
      requestAnimationFrame(() => editor?.refresh());
    } catch (error) {
      console.error(error);
      status.textContent =
        "No se pudo cargar el editor. Revisa la conexión e inténtalo otra vez.";
    }
  }

  shell.querySelector(".gjs-close").addEventListener("click", () => {
    shell.hidden = true;
    document.body.classList.remove("gjs-open");
    isolateEditor(false);
    launcher.focus();
  });
  shell.querySelector("[data-undo]").onclick = () => editor?.UndoManager.undo();
  shell.querySelector("[data-redo]").onclick = () => editor?.UndoManager.redo();
  shell.querySelectorAll("[data-device]").forEach((button) =>
    button.addEventListener("click", () => {
      editor?.setDevice(button.dataset.device);
      shell
        .querySelectorAll("[data-device]")
        .forEach((item) => item.classList.toggle("active", item === button));
    }),
  );
  shell.querySelectorAll("[data-side-tab]").forEach((button) =>
    button.addEventListener("click", () => {
      shell
        .querySelectorAll("[data-side-tab]")
        .forEach((item) => item.classList.toggle("active", item === button));
      shell
        .querySelectorAll("[data-side-panel]")
        .forEach(
          (panel) =>
            (panel.hidden = panel.dataset.sidePanel !== button.dataset.sideTab),
        );
    }),
  );
  shell.querySelector("[data-gjs-save]").addEventListener("click", async () => {
    if (!editor || !shell.isConnected || !signedInUser) return;
    if (shell.querySelector(".cv-upload input:disabled")) {
      status.textContent = "Espera a que termine la subida.";
      return;
    }
    const html = cleanMarkup(layoutSource(editor.getHtml())),
      css = editor.getCss({ avoidProtected: true });
    if (!html.trim()) {
      status.textContent = "Añade contenido antes de guardar.";
      return;
    }
    if (html.length > 50000 || css.length > 30000) {
      status.textContent =
        "El diseño es demasiado grande; simplifícalo antes de guardar.";
      return;
    }
    if (/<script\b|\son[a-z]+\s*=|src\s*=\s*["']data:/i.test(html)) {
      status.textContent =
        "El contenido incluye código o imágenes incrustadas. Usa bloques y URLs HTTPS.";
      return;
    }
    const logoUrl = shell.querySelector("[data-brand-logo]").value.trim(),
      faviconUrl = shell.querySelector("[data-brand-favicon]").value.trim();
    if (
      [logoUrl, faviconUrl].some((url) => /^https:\/\/ibb\.co\//i.test(url))
    ) {
      status.textContent =
        "Usa el enlace directo de la imagen (i.ibb.co), no la página de ImgBB.";
      return;
    }
    if (
      (logoUrl && !safeImageUrl(logoUrl)) ||
      (faviconUrl && !safeImageUrl(faviconUrl))
    ) {
      status.textContent = "Logo y favicon deben usar URL HTTPS válida.";
      return;
    }
    try {
      save.disabled = true;
      status.textContent = "Guardando…";
      const batch = writeBatch(db);
      batch.set(
        doc(db, "ediciones", pageId),
        { gjsHtml: html, gjsCss: css, actualizadoEn: serverTimestamp() },
        { merge: true },
      );
      if (
        logoUrl !== (globalOverrides.logoUrl || "") ||
        faviconUrl !== (globalOverrides.faviconUrl || "")
      ) {
        batch.set(
          doc(db, "siteConfig", "global"),
          { logoUrl, faviconUrl, actualizadoEn: serverTimestamp() },
          { merge: true },
        );
      }
      await batch.commit();
      if (!shell.isConnected) return;
      Object.assign(globalOverrides, { logoUrl, faviconUrl });
      Object.assign(pageOverrides, { gjsHtml: html, gjsCss: css });
      main.innerHTML = html;
      setupTopics();
      applyGrapesCss(pageId, css);
      document
        .querySelectorAll(".brand img")
        .forEach((image) => (image.src = logoUrl || "/assets/logo.svg?v=2"));
      const favicon = document.querySelector("link[rel='icon']");
      if (favicon) favicon.href = faviconUrl || "/assets/favicon.svg?v=2";
      document
        .querySelectorAll(".brand img")
        .forEach((img) => img.removeAttribute("srcset"));
      if (favicon) favicon.removeAttribute("type");
      hydrateMedia();
      editor.clearDirtyCount();
      status.textContent = "Diseño guardado.";
    } catch (error) {
      console.error(error);
      status.textContent =
        error.code === "permission-denied"
          ? "Sin permiso para guardar. Verifica el acceso de administrador."
          : "No se pudo guardar. Puedes volver a intentarlo.";
    } finally {
      save.disabled = false;
    }
  });
}

function applyGrapesCss(id, css) {
  const styleId = `gjs-style-${id}`;
  let style = document.getElementById(styleId);
  if (!style) {
    style = document.createElement("style");
    style.id = styleId;
    document.head.appendChild(style);
  }
  style.textContent = css || "";
}

let signedInUser = null;
watchSession(
  () => {
    signedInUser = null;
    const aula = document.querySelector("#aulaApp");
    if (aula) {
      aula.onclick = null;
      aula.textContent = "Preparando el aula…";
    }
    document.querySelector("#aporteContenido")?.replaceChildren();
    disposeEditor?.();
    disposeEditor = null;
    if (isDynamicPage) document.querySelector("main").replaceChildren();
  },
  async (user, admin, active) => {
    signedInUser = user;
    const pledge = document.querySelector("#pledgeStatus");
    if (pledge)
      pledge.textContent = user
        ? "Ya puedes guardar tu compromiso."
        : "Inicia sesión con Google para guardar tu compromiso.";
    if (user)
      recordVisit(user).catch((error) =>
        console.warn("No se pudo registrar la visita:", error),
      );
    await renderDynamicPage(admin, active);
    if (!active()) return;
    const designReady = loadOverrides(active)
      .then(() => true)
      .catch((error) => {
        console.warn("No se pudo leer el diseño", error);
        return false;
      });
    if (admin && pageReady && !document.querySelector("#aulaApp")) {
      buildEditor(designReady);
      const url = new URL(location.href);
      if (url.searchParams.get("editar") === "1") {
        url.searchParams.delete("editar");
        history.replaceState(null, "", url);
        nav?.querySelector(".edit-page")?.click();
      }
    }
    void addManagedPages();
    await designReady;
    if (!active()) return;
    hydrateMedia();
    setupTopics();
    const aula = document.querySelector("#aulaApp");
    if (aula) {
      const { renderAula } = await import("/js/aula.js?v=aula1");
      if (active()) await renderAula(aula, user, active);
    }
    const contributions = document.querySelector("#aporteContenido");
    if (contributions) {
      const { renderAportes } = await import("/js/aportes.js?v=aula1");
      if (active()) await renderAportes(contributions, user, admin, active);
    }
  },
);

const pledgeForm = document.querySelector("#pledgeForm");
if (pledgeForm) {
  const status = document.querySelector("#pledgeStatus");
  pledgeForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const user = signedInUser;
    if (!user) {
      status.textContent =
        "Inicia sesión con Google para guardar tu compromiso.";
      status.className = "status error";
      return;
    }
    const submit = pledgeForm.querySelector("button[type='submit']");
    submit.disabled = true;
    try {
      await setDoc(
        doc(db, "usuarios", user.uid),
        {
          nombre: document.querySelector("#pledgeName").value.trim(),
          compromiso: document.querySelector("#pledgeText").value.trim(),
          actualizadoEn: serverTimestamp(),
        },
        { merge: true },
      );
      status.textContent = "Tu compromiso quedó guardado.";
      status.className = "status success";
    } catch (error) {
      console.error(error);
      status.textContent = "No se pudo guardar el compromiso.";
      status.className = "status error";
    } finally {
      submit.disabled = false;
    }
  });
}

const chatPanel = document.querySelector("#chatPanel"),
  chatLauncher = document.querySelector("#chatLaunch");
if (chatPanel && chatLauncher) {
  const askAI = setupAssistant(chatPanel);
  chatPanel.setAttribute("role", "dialog");
  chatPanel.setAttribute("aria-modal", "false");
  chatLauncher.replaceChildren(
    makeIcon("sparkles", "chat-launch-icon"),
    Object.assign(document.createElement("span"), {
      className: "chat-launch-text",
      textContent: "Pregunta a Cultura Viva",
    }),
  );
  const chatTitle = chatPanel.querySelector(".chat-head strong");
  if (chatTitle)
    chatTitle.replaceChildren(
      makeIcon("sparkles", "nav-icon"),
      document.createTextNode("Asistente de Cultura Viva"),
    );
  const chatClose = document.querySelector("#chatClose");
  if (chatClose) chatClose.replaceChildren(makeIcon("close", "nav-icon"));
  const welcome = chatPanel.querySelector(".bubble.bot");
  if (welcome)
    welcome.textContent =
      "Hola, soy el asistente de la página. Puedo orientarte sobre los temas educativos publicados en Cultura Viva.";
  document.querySelectorAll(".chat-note").forEach((note) => note.remove());
  const minimizeTimer = setTimeout(
    () => chatLauncher.classList.add("minimized"),
    5000,
  );
  const setChatOpen = (open) => {
    chatLauncher.setAttribute("aria-expanded", String(open));
    chatPanel.classList.toggle("open", open);
    if (open) {
      clearTimeout(minimizeTimer);
      chatLauncher.classList.add("minimized");
      document.querySelector("#chatInput")?.focus();
    }
  };
  chatLauncher.addEventListener("click", () =>
    setChatOpen(!chatPanel.classList.contains("open")),
  );
  chatClose?.addEventListener("click", () => {
    setChatOpen(false);
    chatLauncher.focus();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && chatPanel.classList.contains("open")) {
      setChatOpen(false);
      chatLauncher.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (
      chatPanel.classList.contains("open") &&
      !chatPanel.contains(event.target) &&
      !chatLauncher.contains(event.target)
    )
      setChatOpen(false);
  });
  const form = document.querySelector("#chatForm"),
    input = document.querySelector("#chatInput"),
    messages = document.querySelector("#chatMessages");
  const knowledgePaths = [
    "/",
    "/valores.html",
    "/uniforme.html",
    "/festividades.html",
    "/reciclaje.html",
    "/convivencia.html",
    "/recursos.html",
    "/invierno.html",
    "/embarazo.html",
    "/navidad.html",
    "/pirotecnia.html",
    "/areas.html",
    "/compromiso.html",
    "/contacto.html",
  ];
  let knowledgeCache;
  async function getPublicKnowledge() {
    if (knowledgeCache) return knowledgeCache;
    knowledgeCache = Promise.all(
      knowledgePaths.map(async (path) => {
        try {
          const response = await fetch(path, { credentials: "same-origin" });
          if (!response.ok) return null;
          const parsed = new DOMParser().parseFromString(
            await response.text(),
            "text/html",
          );
          const main = parsed.querySelector("main");
          return main
            ? {
                title: parsed.title || path,
                path,
                text: main.innerText || main.textContent || "",
              }
            : null;
        } catch {
          return null;
        }
      }),
    ).then((pages) => {
      const current = document.querySelector("main");
      if (current && !isDynamicPage)
        pages.unshift({
          title: document.title,
          path: location.pathname,
          text: current.innerText || current.textContent || "",
        });
      const seen = new Set();
      return pages.filter(
        (page) => page && !seen.has(page.path) && (seen.add(page.path), true),
      );
    });
    return knowledgeCache;
  }

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) return;
    if (/sk-or-v1-/i.test(question)) {
      input.value = "";
      const warning = document.createElement("div");
      warning.className = "bubble bot";
      warning.textContent =
        "No envíes claves como preguntas. Usa la opción Activar IA gratuita.";
      messages.append(warning);
      messages.scrollTop = messages.scrollHeight;
      return;
    }
    const userBubble = document.createElement("div");
    userBubble.className = "bubble user";
    userBubble.textContent = question;
    messages.appendChild(userBubble);
    const answerBubble = document.createElement("div");
    answerBubble.className = "bubble bot";
    answerBubble.textContent = "Consultando…";
    messages.appendChild(answerBubble);
    input.value = "";
    form.querySelector("button[type='submit']").disabled = true;
    try {
      const reply = await askAI(question);
      if (reply) {
        answerBubble.textContent = reply;
        return;
      }

      const normalize = (value) =>
        value
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase();
      const summary = topicReply(normalize(question));
      if (summary) {
        answerBubble.textContent = summary;
        return;
      }
      const words = normalize(question).match(/[a-z]{4,}/g) || [];
      const pages = await getPublicKnowledge();
      const matches = pages
        .flatMap((page) =>
          page.text.split(/(?<=[.!?])\s+|\n/).map((text) => ({
            text: text.trim(),
            title: page.title,
            score: words.filter((word) => normalize(text).includes(word))
              .length,
          })),
        )
        .filter((item) => item.score && item.text.length > 35)
        .sort((a, b) => b.score - a.score);
      answerBubble.textContent = matches.length
        ? `Encontré esto en ${matches[0].title}: ${matches[0].text.slice(0, 550)}`
        : "No encontré coincidencias. Prueba con uniforme, valores, convivencia o reciclaje.";
    } finally {
      form.querySelector("button[type='submit']").disabled = false;
      input.focus();
      messages.scrollTop = messages.scrollHeight;
    }
  });
}
