import { publico, invalidar } from "./cache-publica.js";
import { participacion } from "./comunidad.js";
import { decorateNavigation, makeIcon } from "/js/icons.js?v=menu-editor1";
import {
  attachPicker,
  picker,
  hydrateMedia,
  layoutSource,
} from "/js/media.js?v=menu-editor1";
import purify from "/vendor/purify.js";
import { db } from "/js/firebase-client.js?v=menu-editor1";
import { watchSession } from "/js/session.js?v=cursos1";
import {
  collection,
  writeBatch,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const nav = document.querySelector("#siteNav");
const hamburger = document.querySelector("#hamb");
const academicLinks = [
  ["Vivi", "/vivi"],
  ["Bienestar y autoestima", "/bienestar.html"],
  ["Estilo personal", "/estilo.html"],
  ["Aportes de docentes", "/aportes"],
  ["Invierno", "/invierno.html"],
  ["Prevención adolescente", "/embarazo.html"],
  ["Navidad", "/navidad.html"],
  ["Pirotecnia", "/pirotecnia.html"],
  ["Áreas públicas", "/areas.html"],
];
academicLinks.forEach(([label, href]) => {
  if (nav && !nav.querySelector(`a[href="${href}"]`)) {
    const link = document.createElement("a");
    link.href = href;
    link.textContent = label;
    nav.appendChild(link);
  }
});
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
function setNavigationOpen(open) {
  nav?.classList.toggle("open", open);
  hamburger?.setAttribute("aria-expanded", String(open));
  hamburger?.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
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

async function addManagedPages(admin) {
  if (!nav) return;
  try {
    const pages = await publico("menu",async()=>{
      const snapshots=await getDocs(query(collection(db,"paginas"),where("publicada","==",true)));
      const items=[];
      snapshots.forEach(snapshot=>{
        const {slug,titulo}=snapshot.data();
        items.push({slug,titulo});
      });
      return items;
    },admin);
    pages.forEach((page) => {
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
    decorateNavigation(nav);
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

const topicVideo = document.querySelector("main > [data-topic-media]");
const topicNavigation = ".topic-video-link,[data-topic-media]";

function restoreTopicVideo(main) {
  if (!topicVideo || topicVideo.isConnected) return;
  main.querySelectorAll("[data-topic-media]").forEach((copy) => copy.remove());
  const hero = main.querySelector(".page-hero");
  if (hero) hero.after(topicVideo);
  else main.prepend(topicVideo);
}

function topicLayout(main) {

  const draft = main.cloneNode(true);
  draft.querySelectorAll("[data-topic-media],[data-reflexion],.login-compromiso").forEach(el=>el.remove());
  draft.querySelector("#vivi")?.replaceChildren();
  return draft.innerHTML;
}

function zoneFor(element) {
  if (
    element.closest(
      ".header-actions,.visual-editor,#siteNav,.nav-auth,.quick-links,.hamb,.gjs-shell",
    ) || element.closest(topicNavigation)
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
    // El contenido nuevo no cambia las posiciones de las ediciones anteriores.
    const siblings = [...parent.children].filter((child) => !child.matches(topicNavigation));
    indexes.unshift(siblings.indexOf(current));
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

async function loadOverrides(active, admin) {
  async function design(collection,id) {
    const data = await publico(collection+"/"+id,async()=>
      (await getDoc(doc(db,collection,id))).data() ?? null,admin);
    return {exists:()=>data!==null,data:()=>data};
  }
  pageOverrides = { textos: {}, imagenes: {}, estilos: {} };
  const [globalSnapshot, pageSnapshot] = await Promise.all([
    design("siteConfig", "global"),
    pageReady ? design("ediciones", pageId) : { exists: () => false },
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
      restoreTopicVideo(main);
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
    Escuela: ["valores", "uniforme", "estilo", "convivencia", "recursos"],
    Cultura: ["festividades", "navidad"],
    Ambiente: ["areas", "reciclaje", "invierno"],
    Prevención: ["bienestar", "estilo", "embarazo", "pirotecnia", "invierno"],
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
function buildEditor(designReady, active) {
  const main = document.querySelector("#pledgeForm")
    ? document.querySelector(".page-hero .wrap")
    : document.querySelector("main");
  if (!main || main.querySelector("form")) return;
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
  shell.innerHTML = `<header class="cv-toolbar"><button type="button" class="gjs-close" aria-label="Cerrar editor"><svg><use href="/assets/icons.svg?v=menu-editor1#close"></use></svg></button><strong>Editor visual</strong><button type="button" data-undo aria-label="Deshacer" title="Deshacer">↶</button><button type="button" data-redo aria-label="Rehacer" title="Rehacer">↷</button><div class="gjs-devices"><button type="button" data-device="Desktop">Escritorio</button><button type="button" data-device="Tablet">Tablet</button><button type="button" data-device="Mobile portrait">Móvil</button></div><button type="button" class="btn" data-gjs-save>Guardar</button></header><div class="gjs-workspace"><aside class="gjs-sidebar"><div class="editor-tabs"><button type="button" class="active" data-side-tab="blocks">Insertar</button><button type="button" data-side-tab="styles">Estilo</button><button type="button" data-side-tab="brand">Marca</button></div><div class="gjs-sidebar-section" data-side-panel="blocks"><div id="gjs-blocks"></div></div><div class="gjs-sidebar-section" data-side-panel="styles" hidden><div id="gjs-styles"></div></div><div class="gjs-sidebar-section" data-side-panel="brand" hidden><label>URL HTTPS del logo<input type="url" data-brand-logo placeholder="https://..." inputmode="url"></label><label>URL HTTPS del favicon<input type="url" data-brand-favicon placeholder="https://..." inputmode="url"></label><p class="gjs-hint">Puedes elegir un archivo o usar una dirección HTTPS.</p></div><p class="gjs-hint">Doble clic en un texto para editarlo. Toca un bloque para añadirlo o arrástralo al lienzo. Para cambiar una imagen, selecciónala antes de subir otra.</p></aside><div id="gjs-canvas"></div></div><p class="gjs-status" data-gjs-status role="status"></p>`;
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
        "body>header,body>main,body>footer",
      )
      .forEach((node) => (node.inert = open));
  }
  disposeEditor = () => {
    isolateEditor(false);
    editor?.destroy();
    shell.remove();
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
  const close = shell.querySelector(".gjs-close");
  shell.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      save.click();
    }
  });
  async function openEditor() {
    if (!shell.hidden || !shell.isConnected || !active()) return;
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
          components: cleanMarkup(layoutSource(topicLayout(main))),
          panels: { defaults: [] },
          i18n: { detectLocale: false, locale: "es", messages: { es } },
          showOffsets: false,
          noticeOnUnload: true,
          cssIcons: "",
          style: saved.gjsCss || "",
          canvas: {
            styles: ["/css/styles.css?v=menu-editor1", "/css/theme.css?v=cursos1"],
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
    hamburger?.focus();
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
    if (!editor || !shell.isConnected || !active()) return;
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
      invalidar("ediciones/"+pageId);
      invalidar("siteConfig/global");
      if (!shell.isConnected) return;
      Object.assign(globalOverrides, { logoUrl, faviconUrl });
      Object.assign(pageOverrides, { gjsHtml: html, gjsCss: css });
      main.innerHTML = html;
      restoreTopicVideo(main);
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

watchSession(
  () => {
    document.querySelector("[data-reflexion]")?.remove();
    document.querySelector("#vivi")?.replaceChildren();
    const commitments = document.querySelector("#commitments");
    if (commitments) {
      commitments.querySelector("form").hidden = true;
      commitments.querySelector("#commitmentList").replaceChildren();
      commitments.querySelector("#moreCommitments").hidden = true;
      commitments.querySelector("#previousCommitments").hidden = true;
      commitments.querySelector("#privateCommitmentList").replaceChildren();
    }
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
  async (user, admin, active, course) => {
    await renderDynamicPage(admin, active);
    if (!active()) return;
    const designReady = loadOverrides(active, admin)
      .then(() => true)
      .catch((error) => {
        console.warn("No se pudo leer el diseño", error);
        return false;
      });
    if (admin && pageReady && !document.querySelector("#aulaApp, #aporteContenido, #vivi")) {
      buildEditor(designReady, active);
      const url = new URL(location.href);
      if (url.searchParams.get("editar") === "1") {
        url.searchParams.delete("editar");
        history.replaceState(null, "", url);
        nav?.querySelector(".edit-page")?.click();
      }
    }
    void addManagedPages(admin);
    await designReady;
    if (!active()) return;
    hydrateMedia();
    setupTopics();
    void participacion(user,active);
    if(document.querySelector("#vivi")) {
      const {iniciar}=await import("./vivi.js");
      if(active()) iniciar(user,active);
    }
    const commitments = document.querySelector("#commitments");
    if (commitments) {
      const { showCommitments } = await import("/js/compromisos.js?v=siete-dias1");
      if (active()) await showCommitments(commitments, user, admin, active);
    }
    const aula = document.querySelector("#aulaApp");
    if (aula) {
      const { renderAula } = await import("/js/aula.js?v=cursos1");
      if (active()) await renderAula(aula, user, active, course);
    }
    const contributions = document.querySelector("#aporteContenido");
    if (contributions) {
      const { renderAportes } = await import("/js/aportes.js?v=aportes1");
      if (active()) await renderAportes(contributions, user, admin, active);
    }
  },
);
