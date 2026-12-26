import { db } from "/js/firebase-client.js?v=menu-editor1";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { publico } from "./cache-publica.js";
import { hydrateMedia } from "/js/media.js?v=menu-editor1";
import { decorateNavigation, makeIcon } from "/js/icons.js?v=menu-editor1";

export const topics = {
  valores: "Valores y principios",
  uniforme: "Uniforme escolar",
  estilo: "Piercings, aretes y maquillaje",
  convivencia: "Respeto entre compañeros",
  recursos: "Recursos educativos",
  festividades: "Festividades",
  navidad: "Navidad",
  areas: "Áreas públicas",
  reciclaje: "Reciclaje y ambiente",
  invierno: "Invierno",
  bienestar: "Bienestar y autoestima",
  embarazo: "Prevención adolescente",
  pirotecnia: "Uso de pirotecnia",
};
export function address(key) {
  return key.startsWith("categoria-")
    ? "/pagina?slug=" + key.slice(10)
    : "/" + key;
}
function node(tag, parent, text = "", style = "") {
  const el = document.createElement(tag);
  el.className = style;
  el.textContent = text;
  parent.append(el);
  return el;
}
export function https(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url
      : null;
  } catch {
    return null;
  }
}
function image(parent, data, style) {
  if (!https(data.imagenUrl)) return;
  const img = node("img", parent, "", style);
  img.alt = data.alt;
  img.referrerPolicy = "no-referrer";
  const url = https(data.imagenUrl);
  // Los dos dominios de Hosting comparten las imágenes de Firestore.
  img.src =
    url.pathname === "/assets/media.svg" && /^#cv-[a-f0-9-]{36}$/.test(url.hash)
      ? location.origin + url.pathname + url.hash
      : url.href;
}
export function renderArticle(parent, data, cover = false) {
  const article = node("article", parent, "", "cv-publication");
  if (cover) node("p", article, data.grupo, "eyebrow");
  node(cover ? "h1" : "h2", article, data.titulo);
  image(article, data, "cv-cover");
  if (data.texto) node("p", article, data.texto, "cv-copy");
  if (/^[\w-]{11}$/.test(data.video)) {
    const frame = node("iframe", article);
    frame.title = "Video · " + data.titulo;
    frame.loading = "lazy";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = "https://www.youtube-nocookie.com/embed/" + data.video;
  }
  if (https(data.enlace)) {
    const link = node("a", article, "Consultar recurso ↗", "btn");
    link.href = data.enlace;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  void hydrateMedia(article);
}
const time = (d) => d.creado?.seconds ?? d.creado;
export function catalog(fresh) {
  return publico(
    "categorias",
    async () => {
      const result = await getDocs(collection(db, "paginas"));
      return result.docs.map((d) => d.data()).sort((a, b) => time(a) - time(b));
    },
    fresh,
  );
}
function addCard(grid, d) {
  const card = node("article", grid, "", "card site-card");
  card.dataset.key = d.clave;
  card.dataset.group = d.grupo;
  image(card, d, "cv-topic-image");
  node("div", card, "", "icon-card").append(
    makeIcon("book-open", "content-icon"),
  );
  const body = node("div", card);
  node("h3", body, d.titulo);
  node("p", body, d.texto.length > 110 ? d.texto.slice(0, 109) + "…" : d.texto);
  node("a", body, "Entrar a la sección →").href = address(d.destino);
  void hydrateMedia(card);
}
async function menu(nav, admin, active) {
  const list = await catalog(admin);
  if (!active()) return false;
  const grid = document.querySelector("main .site-card")?.closest(".grid");
  let added = false;
  for (const d of list) {
    if (
      nav &&
      ![...nav.querySelectorAll("a")].some(
        (a) => a.getAttribute("href") === address(d.destino),
      )
    )
      node("a", nav, d.titulo).href = address(d.destino);
    if (grid && !grid.querySelector('[data-key="' + d.clave + '"]')) {
      addCard(grid, d);
      added = true;
    }
  }
  decorateNavigation(nav);
  if (document.querySelector("[data-managed-page]")) {
    const slug = new URLSearchParams(location.search).get("slug");
    for (const link of nav?.querySelectorAll('a[href^="/pagina?"]') || []) {
      if (new URL(link.href).searchParams.get("slug") === slug)
        link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
  }
  return added;
}
function categoryMessage(main, retry = false) {
  main.replaceChildren();
  const panel = node("section", main, "", "wrap cv-feed");
  const card = node("div", panel, "", "cv-publication");
  const title = retry ? "No se pudo cargar la categoría" : "Categoría no disponible";
  document.title = title + " | Cultura Viva";
  node("h1", card, title);
  node("p", card, retry
    ? "Comprueba tu conexión y vuelve a intentarlo."
    : "Revisa el enlace o elige otro tema de Cultura Viva.");
  if (retry) {
    const button = node("button", card, "Reintentar", "btn");
    button.type = "button";
    button.onclick = () => location.reload();
  }
  node("a", retry ? node("p", card) : card, "Explorar los temas", retry ? "" : "btn").href = "/#temas";
}

async function publications(main, admin, active) {
  let key = main.dataset.topic;
  if (main.hasAttribute("data-managed-page")) {
    const slug = new URLSearchParams(location.search).get("slug") || "";
    const heading = node("p", main, "Cargando categoría…", "section wrap");
    const page =
      /^[a-z0-9-]{1,60}$/.test(slug) &&
      (await getDoc(doc(db, "paginas", slug)));
    if (!active()) return;
    if (!page || !page.exists()) {
      categoryMessage(main);
      return;
    }
    const data = page.data();
    key = data.destino;
    main.dataset.topic = data.clave;
    main.classList.add("topic-page");
    document.title = data.titulo + " | Cultura Viva";
    heading.remove();
    renderArticle(node("section", main, "", "wrap cv-feed"), data, true);
  }
  if (!key) return;
  const posts = await publico(
    "posts/" + key,
    async () => {
      const result = await getDocs(
        query(collection(db, "ampliaciones"), where("destino", "==", key)),
      );
      return result.docs.map((d) => d.data()).sort((a, b) => time(a) - time(b));
    },
    admin,
  );
  if (!active()) return;
  main.querySelector("[data-additions]")?.remove();
  if (!posts.length) return;
  const feed = node("section", main, "", "wrap cv-feed");
  feed.dataset.additions = "";
  posts.forEach((d) => renderArticle(feed, d));
}
export async function loadCatalog(nav, admin, active) {
  const main = document.querySelector("main");
  const added = menu(nav, admin, active).catch(() => false);
  if (main)
    try {
      await publications(main, admin, active);
    } catch {
      if (active()) {
        if (main.hasAttribute("data-managed-page") && !main.querySelector("h1")) {
          categoryMessage(main, true);
          return added;
        }
        node(
          "p",
          main,
          "No se pudo cargar el contenido adicional. Recarga para reintentar.",
          "wrap callout",
        );
      }
    }
  return added;
}
