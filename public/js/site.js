import { setupTopics } from "./temas.js";
import { loadCatalog } from "./catalogo.js";
import { participacion } from "./comunidad.js";
import { makeIcon } from "/js/icons.js?v=menu-editor1";
import { watchSession } from "/js/session.js?v=cursos1";

const immediatePages = new Set(["/admin", "/buzon", "/compromiso", "/contacto", "/edicion", "/vivi"]);

function syncPageTransition(event) {
  if (!event.viewTransition) return;
  let reduce = document.documentElement.classList.contains("menos-movimiento");
  try {
    reduce ||= localStorage.getItem("cv-menos-movimiento") === "1";
  } catch {}
  const destination = event.type === "pageswap" && event.activation?.entry?.url;
  const immediate = destination && immediatePages.has(new URL(destination).pathname.replace(/(?:\.html|\/)$/, ""));
  if (reduce || immediate) {
    event.viewTransition.skipTransition();
    return;
  }
  if (event.type === "pagereveal")
    document.documentElement.classList.add("cv-page-transition");
}

window.addEventListener("pageswap", syncPageTransition);
window.addEventListener("pagereveal", syncPageTransition);

const nav = document.querySelector("#siteNav");
const hamburger = document.querySelector("#hamb");
const academicLinks = [
  ["Vivi", "/vivi"],
  ["Bienestar y autoestima", "/bienestar"],
  ["Estilo personal", "/estilo"],
  ["Invierno", "/invierno"],
  ["Prevención adolescente", "/embarazo"],
  ["Navidad", "/navidad"],
  ["Pirotecnia", "/pirotecnia"],
  ["Áreas públicas", "/areas"],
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
document.addEventListener("focusin", event=>{
  if(nav?.classList.contains("open") && !nav.contains(event.target) && event.target!==hamburger)
    setNavigationOpen(false);
});
nav?.addEventListener("click", (event) => {
  if (event.target.closest("a")) setNavigationOpen(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav?.classList.contains("open")) {
    setNavigationOpen(false);
    hamburger.focus({preventScroll:true});
  }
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

watchSession(
  () => {
    setupTopics();
    document.querySelector("[data-reflexion]")?.remove();
    document.querySelector("#vivi")?.replaceChildren();
    const commitments = document.querySelector("#commitments");
    if (commitments) {
      const form = commitments.querySelector("form");
      form.hidden = true;
      form.reset();
      form.onsubmit = null;
      commitments.querySelector("[role=status]").textContent = "";
      commitments.querySelector("#commitmentList").replaceChildren();
      commitments.querySelector("#moreCommitments").hidden = true;
      commitments.querySelector("#commitmentIdentity").replaceChildren();
      form.elements.texto.oninput = null;
    }
    const aula = document.querySelector("#aulaApp");
    if (aula) {
      aula.onclick = null;
      aula.textContent = "Preparando el aula…";
    }
    document.querySelector("#aporteContenido")?.replaceChildren();
    document.querySelector('[data-managed-page]')?.replaceChildren();
  },
  async (user, admin, active, course) => {
    setupTopics(user, active);
    const catalog = loadCatalog(nav, admin, active);
    if (document.querySelector('[data-managed-page]')) await catalog;
    else void catalog.then(added => {
      if (added && active()) setupTopics(user, active);
    });
    if (!active()) return;
    const channels = document.querySelector("#channels");
    if (channels) void import("./canales.js").then(m=>active() && m.channelsView(channels,false,active));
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
      if (active()) await renderAportes(contributions, user, active);
    }
  },
);
