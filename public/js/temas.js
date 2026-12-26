import { observar } from "./viva-db.js";

const categories = {
  Todos: [],
  Otros: ["otros"],
  Docentes: ["aportes"],
  Escuela: ["valores", "uniforme", "estilo", "convivencia", "recursos"],
  Cultura: ["festividades", "navidad"],
  Ambiente: ["areas", "reciclaje", "invierno"],
  Prevención: ["bienestar", "estilo", "embarazo", "pirotecnia", "invierno"],
};
const normalize = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const widgets = new WeakMap();

// Actualiza los filtros cuando llegan las categorías publicadas.
function removeControls(section) {
  section
    .querySelectorAll(
      ".topic-controls,.topic-search,.topic-results,.topic-done",
    )
    .forEach((el) => el.remove());
  section
    .querySelector(".site-card")
    ?.closest(".grid")
    ?.removeAttribute("hidden");
  section
    .querySelectorAll(".site-card")
    .forEach((card) => (card.hidden = false));
}

function build(section) {
  removeControls(section);
  const items = [...section.querySelectorAll(".site-card")].map((card) => {
    const link = card.querySelector("a");
    const route =
      card.dataset.key || link?.pathname.replace(/^\/|\.html$|\/$/g, "") || "";
    const title = card.querySelector("h3")?.textContent.trim();
    if (title && link)
      link.setAttribute("aria-label", link.textContent.trim() + " " + title);
    return { card, route };
  });
  const search = document.createElement("div");
  search.className = "topic-search";
  search.innerHTML = `<label><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
    <input type="search" aria-label="Buscar temas" placeholder="Buscar temas…" maxlength="90" autocomplete="off"></label>
    <span role="status" aria-live="polite"></span>`;
  const input = search.querySelector("input");
  const group = document.createElement("div");
  group.className = "topic-controls";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Filtrar temas");
  const empty = document.createElement("div");
  empty.className = "topic-results";
  empty.innerHTML =
    '<strong>No encontramos temas con esos filtros.</strong><button type="button">Ver todos los temas</button>';
  const grid = section.querySelector(".grid");
  grid.before(search, group, empty);
  let selected = "Todos",
    reviewed = {};
  function filter() {
    const words = normalize(input.value.trim()).split(/\s+/);
    let count = 0,
      library = false;
    for (const { card, route } of items) {
      const match =
        selected === "Todos" ||
        (selected === "Pendientes"
          ? route !== "aportes" && !reviewed[route]
          : card.dataset.group === selected ||
            categories[selected].includes(route));
      const content = normalize(
        [
          route,
          ...[...card.querySelectorAll("h3,p")].map((el) => el.textContent),
        ].join(" "),
      );
      card.hidden = !(match && words.every((word) => content.includes(word)));
      if (!card.hidden && route === "aportes") library = true;
      else if (!card.hidden) count++;
    }
    for (const button of group.children)
      button.setAttribute(
        "aria-pressed",
        String(button.textContent === selected),
      );
    search.querySelector("span").textContent =
      library && !count
        ? "Biblioteca docente"
        : count +
          " de " +
          items.filter((i) => i.route !== "aportes").length +
          " temas";
    empty.hidden = count > 0 || library;
    grid.hidden = !empty.hidden;
  }
  function add(label) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.onclick = () => {
      selected = label;
      filter();
    };
    group.append(b);
    return b;
  }
  for (const [label, routes] of Object.entries(categories))
    if (
      !routes.length ||
      items.some(
        (i) => i.card.dataset.group === label || routes.includes(i.route),
      )
    )
      add(label);
  const pending = add("Pendientes");
  input.oninput = filter;
  empty.querySelector("button").onclick = () => {
    input.value = "";
    selected = "Todos";
    filter();
    input.focus();
  };
  function update(data) {
    reviewed = data || {};
    pending.hidden = !data;
    if (!data && selected === "Pendientes") selected = "Todos";
    for (const { card, route } of items) {
      card.querySelector(".topic-done")?.remove();
      if (reviewed[route]) {
        const badge = document.createElement("span");
        badge.className = "topic-done";
        badge.textContent = "✓ Revisado";
        card.append(badge);
      }
    }
    filter();
  }
  update(null);
  return {
    update,
    search,
    size: items.length,
    state: () => ({ selected, words: input.value }),
  };
}

let stop;
export function setupTopics(user = null, active = () => true) {
  stop?.();
  stop = undefined;
  const section = document.querySelector("main .site-card")?.closest("section");
  if (!section?.querySelector(".grid")) return;
  section.id = "temas";
  const link = document.querySelector(".hero .btn");
  if (
    link?.textContent.trim() === "Explorar la página →" &&
    link.pathname === "/valores.html"
  ) {
    link.href = "#temas";
    link.textContent = "Explorar los temas →";
  }
  const old = widgets.get(section);
  if (
    !old?.search.isConnected ||
    old.size !== section.querySelectorAll(".site-card").length
  ) {
    const state = old?.state();
    const next = build(section);
    widgets.set(section, next);
    if (state) {
      next.search.querySelector("input").value = state.words;
      [...section.querySelectorAll(".topic-controls button")]
        .find((b) => b.textContent === state.selected)
        ?.click();
    }
  }
  const widget = widgets.get(section);
  widget.update(null);
  if (!user) return;
  const update = (data) => {
    if (active() && widget.search.isConnected) widget.update(data);
  };
  stop = observar(
    user,
    "temas",
    (data) => update(data || {}),
    () => update(null),
  );
}
