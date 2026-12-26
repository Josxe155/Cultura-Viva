import { guardar } from "./viva-db.js";
import { iniciarAudio, sonar } from "./efectos.js";

const html = document.documentElement;
const system = matchMedia("(prefers-color-scheme: dark)");
const tabs = [
  ["vista", "Apariencia", "sparkles"],
  ["lectura", "Lectura", "type"],
  ["sonido", "Sonido", "ear"],
  ["navegar", "Navegación", "layout"],
];
const groups = {
  vista: [
    [
      "menos-movimiento",
      "Reducir animaciones",
      "Limita el movimiento en toda la página y el jardín.",
    ],
    [
      "enlaces-visibles",
      "Subrayar enlaces",
      "Distingue los enlaces sin depender del color.",
    ],
  ],
  lectura: [
    [
      "lectura-amplia",
      "Más espacio entre líneas",
      "Separa las líneas de los textos educativos.",
    ],
    [
      "titulos-simples",
      "Títulos sencillos",
      "Usa la misma tipografía que en los párrafos.",
    ],
    [
      "lectura-estrecha",
      "Líneas más cortas",
      "Limita el ancho de los párrafos en los temas.",
    ],
  ],
  sonido: [
    [
      "sin-vivi",
      "Efectos de Vivi",
      "Sonidos de las emociones, independientes del altavoz.",
      true,
    ],
    [
      "sin-jardin",
      "Sonidos del jardín",
      "Escucha la siembra, el riego y la cosecha.",
      true,
    ],
  ],
  navegar: [
    [
      "barra-lectura",
      "Progreso de lectura",
      "Sigue tu posición al leer cualquier tema.",
    ],
    [
      "subir-inicio",
      "Volver arriba",
      "Muestra una flecha al bajar por páginas largas.",
    ],
    [
      "temas-compactos",
      "Portada compacta",
      "Explora los temas sin las imágenes de las tarjetas.",
    ],
    [
      "foco-alto",
      "Foco de teclado destacado",
      "Resalta el elemento seleccionado con la tecla Tab.",
    ],
  ],
};

function store(key, value) {
  try {
    localStorage.setItem("cv-" + key, String(value));
    return true;
  } catch {
    return false;
  }
}
function flag(key, on) {
  html.classList.toggle(key, on);
  return store(key, on ? 1 : 0);
}
export function accountTheme(dark) {
  if (html.classList.contains("tema-auto")) return;
  flag("noche", dark);
  const input = document.querySelector(
    '.preferencias [value="' + (dark ? "oscuro" : "claro") + '"]',
  );
  if (input) input.checked = true;
}
system.addEventListener?.("change", () => {
  if (html.classList.contains("tema-auto"))
    html.classList.toggle("noche", system.matches);
});

const progress = document.createElement("div");
progress.className = "reading-track";
progress.setAttribute("aria-hidden", "true");
const topButton = document.createElement("button");
topButton.className = "back-up";
topButton.title = "Volver arriba";
topButton.setAttribute("aria-label", topButton.title);
topButton.innerHTML =
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 14l7-7 7 7M12 7v12"/></svg>';
topButton.onclick = () => {
  window.scrollTo({
    top: 0,
    behavior:
      html.classList.contains("menos-movimiento") ||
      matchMedia("(prefers-reduced-motion:reduce)").matches
        ? "instant"
        : "smooth",
  });
  document.querySelector("header .brand")?.focus({ preventScroll: true });
};
document.body.append(progress, topButton);
const topic = document.querySelector("main[data-topic],main[data-managed-page]");
function position() {
  topButton.hidden =
    !html.classList.contains("subir-inicio") || scrollY < innerHeight * 0.7;
  progress.hidden = !topic || !html.classList.contains("barra-lectura");
  if (!progress.hidden) {
    const end = topic.getBoundingClientRect().bottom + scrollY - innerHeight;
    progress.style.transform =
      "scaleX(" + Math.min(1, Math.max(0, scrollY) / Math.max(1, end)) + ")";
  }
}
position();
window.addEventListener("scroll", position, { passive: true });
window.addEventListener("resize", position);
if (topic && "ResizeObserver" in window)
  new ResizeObserver(position).observe(topic);

const icon = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><use href="/assets/icons.svg#${name}"/></svg>`;
const switches = (id) =>
  groups[id]
    .map(
      ([key, title, desc]) => `
 <label class="pref-row">
  <span><b>${title}</b><small>${desc}</small></span>
  <input type="checkbox" role="switch" aria-label="${title}" data-key="${key}">
 </label>`,
    )
    .join("");
function options(name, values) {
  return `<div class="pref-options ${name}">${values
    .map(
      ([key, label]) => `
  <label><input type="radio" name="${name}" value="${key}" aria-label="${name === "tema" ? "Modo " : ""}${label.toLowerCase()}">
   <span>${name === "tema" ? '<i aria-hidden="true"></i>' : ""}${label}</span></label>`,
    )
    .join("")}</div>`;
}
export function openSettings(user, returnFocus) {
  const modal = document.createElement("dialog");
  modal.className = "preferencias";
  modal.setAttribute("aria-labelledby", "pref-title");
  modal.innerHTML = `
  <div class="pref-banner">
   <div><small>${icon("settings")} CULTURA VIVA</small><h2 id="pref-title">Configuración</h2></div>
   <button type="button" data-close aria-label="Cerrar configuración">${icon("close")}</button>
  </div>
  <div class="pref-main">
   <div role="tablist" aria-label="Ajustes">${tabs
     .map(
       ([id, title, symbol]) => `
    <button role="tab" id="tab-${id}" aria-controls="pref-${id}">${icon(symbol)}${title}</button>`,
     )
     .join("")}
   </div>
   <div class="pref-content">
    <section id="pref-vista" role="tabpanel" aria-labelledby="tab-vista">
     <h3>Tema de la página</h3>
     ${options("tema", [
       ["claro", "Claro"],
       ["oscuro", "Oscuro"],
       ["sistema", "Sistema"],
     ])}
     <p class="pref-hint">Sistema sigue el modo claro u oscuro de tu dispositivo.</p>
     ${switches("vista")}
    </section>
    <section id="pref-lectura" role="tabpanel" aria-labelledby="tab-lectura" hidden>
     <h3>Tamaño del texto</h3>
     ${options("tamano", [
       ["normal", "Normal"],
       ["medio", "Mediano"],
       ["grande", "Grande"],
     ])}
     <div class="pref-example"><b>Vista previa</b><p>Una idea compartida puede cambiar el día de todo un curso.</p></div>
     ${switches("lectura")}
    </section>
    <section id="pref-sonido" role="tabpanel" aria-labelledby="tab-sonido" hidden>
     <h3>Efectos de sonido</h3>
     <div class="volume-box">
      <label for="pref-volume">Volumen <output for="pref-volume"></output></label>
      <input id="pref-volume" type="range" min="0" max="100" step="5">
      <button class="pref-test"><svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" d="M7 5v14l12-7z"/></svg> Probar sonido</button>
     </div>
     ${switches("sonido")}
     <p class="pref-hint">La lectura en voz alta se controla desde el altavoz del chat de Vivi.</p>
    </section>
    <section id="pref-navegar" role="tabpanel" aria-labelledby="tab-navegar" hidden>
     <h3>Al recorrer la página</h3>
     ${switches("navegar")}
    </section>
   </div>
  </div>
  <div class="pref-bottom"><div><button class="pref-reset">Restablecer ajustes</button><p role="status"></p></div><button class="btn" data-close>Listo</button></div>
  <div class="pref-confirm" hidden>
   <h3>¿Restablecer los ajustes?</h3>
   <p>Volverás al modo claro y a los ajustes iniciales de este menú. Mantendrás tu perfil, progreso, jardín y conversaciones.</p>
   <div><button data-cancel>Cancelar</button><button class="btn" data-reset>Restablecer</button></div>
  </div>`;
  const all = (sel) => [...modal.querySelectorAll(sel)],
    one = (sel) => modal.querySelector(sel);
  const buttons = all('[role="tab"]');
  const note = one('[role="status"]');
  const range = one("input[type=range]");
  const test = one(".pref-test");
  const main = one(".pref-main"),
    footer = one(".pref-bottom"),
    confirm = one(".pref-confirm");
  let changes = 0;
  let persistent = true;
  const announce = (message = "Guardado en este dispositivo") => {
    note.textContent = persistent
      ? message
      : "Disponible solo en esta página. El almacenamiento está bloqueado.";
  };
  function updateVolume() {
    one("output").textContent = range.value + " %";
    test.disabled =
      !Number(range.value) ||
      (!one('[data-key="sin-vivi"]').checked &&
        !one('[data-key="sin-jardin"]').checked);
  }
  function refresh() {
    const theme = html.classList.contains("tema-auto")
      ? "sistema"
      : html.classList.contains("noche")
        ? "oscuro"
        : "claro";
    const size = html.classList.contains("letra-grande")
      ? "grande"
      : html.classList.contains("letra-media")
        ? "medio"
        : "normal";
    one('[value="' + theme + '"]').checked = true;
    one('[value="' + size + '"]').checked = true;
    for (const [key, , , invert = false] of Object.values(groups).flat()) {
      one('[data-key="' + key + '"]').checked =
        html.classList.contains(key) !== invert;
    }
    range.value = html.dataset.volumen || "100";
    updateVolume();
    position();
  }
  function activate(i) {
    buttons.forEach((b, j) => {
      b.tabIndex = i === j ? 0 : -1;
      b.setAttribute("aria-selected", String(i === j));
      one("#" + b.getAttribute("aria-controls")).hidden = i !== j;
    });
    one(".pref-content").scrollTop = 0;
  }
  buttons.forEach((b, i) => {
    b.onclick = () => activate(i);
    b.onkeydown = (e) => {
      const next = {
        ArrowLeft: i - 1,
        ArrowRight: i + 1,
        ArrowUp: i - 1,
        ArrowDown: i + 1,
        Home: 0,
        End: buttons.length - 1,
      }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      const n = (next + buttons.length) % buttons.length;
      activate(n);
      buttons[n].focus();
    };
  });
  const setFlag = (key, on) => {
    persistent = flag(key, on) && persistent;
  };
  async function theme(value) {
    const revision = ++changes;
    const auto = value === "sistema",
      dark = auto ? system.matches : value === "oscuro";
    setFlag("tema-auto", auto);
    setFlag("noche", dark);
    if (auto || !user) {
      announce();
      return;
    }
    announce("Sincronizando tema…");
    try {
      await guardar(user, "preferencias/noche", dark);
      if (revision === changes) announce("Tema guardado en tu cuenta");
    } catch {
      if (revision === changes) announce("Tema local. No se pudo sincronizar.");
    }
  }
  all("[name=tema]").forEach((r) => (r.onchange = () => theme(r.value)));
  all("[name=tamano]").forEach(
    (r) =>
      (r.onchange = () => {
        setFlag("letra-grande", r.value === "grande");
        setFlag("letra-media", r.value === "medio");
        announce();
        position();
      }),
  );
  for (const [key, , , invert = false] of Object.values(groups).flat()) {
    const input = one('[data-key="' + key + '"]');
    input.onchange = () => {
      setFlag(key, input.checked !== invert);
      announce();
      updateVolume();
      position();
    };
  }
  range.oninput = () => {
    html.dataset.volumen = range.value;
    persistent = store("volumen", range.value) && persistent;
    updateVolume();
    announce();
  };
  test.onclick = () => {
    iniciarAudio();
    const garden = one('[data-key="sin-jardin"]').checked;
    sonar(garden ? "agua" : "feliz", garden ? "jardin" : "vivi");
  };
  function confirmation(open) {
    main.hidden = footer.hidden = open;
    confirm.hidden = !open;
    one(open ? "[data-cancel]" : ".pref-reset").focus();
  }
  one(".pref-reset").onclick = () => confirmation(true);
  one("[data-cancel]").onclick = () => confirmation(false);
  one("[data-reset]").onclick = () => {
    for (const [key] of Object.values(groups).flat()) setFlag(key, false);
    setFlag("letra-grande", false);
    setFlag("letra-media", false);
    range.value = "100";
    range.oninput();
    void theme("claro");
    refresh();
    activate(0);
    confirmation(false);
  };
  modal.oncancel = (e) => {
    if (!confirm.hidden) {
      e.preventDefault();
      confirmation(false);
    }
  };
  for (const close of all("[data-close]")) close.onclick = () => modal.close();
  modal.onclose = () => {
    modal.remove();
    returnFocus.focus({ preventScroll: true });
  };
  document.body.append(modal);
  activate(0);
  refresh();
  announce(
    user && !html.classList.contains("tema-auto")
      ? "Claro y oscuro se sincronizan con tu cuenta"
      : "Ajustes de este dispositivo",
  );
  modal.showModal();
  buttons[0].focus({ preventScroll: true });
}
