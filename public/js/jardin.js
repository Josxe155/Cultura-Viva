import { iniciarAudio, sonar } from "./efectos.js";
import { precios, moneda } from "./avance.mjs";
import { leer, cambiar } from "./viva-db.js";
const varieties = [
  { key: "fresa", label: "Fresa", icon: "🍓", goal: 3 },
  { key: "calabaza", label: "Calabaza", icon: "🎃", goal: 8 },
  { key: "lavanda", label: "Lavanda", icon: "🪻", goal: 15 },
];
const nombres = {
  terreno: "Terreno",
  azada: "Azada",
  girasol: "Girasol",
  manzano: "Manzano",
  naranjo: "Naranjo",
  fuente: "Fuente",
  brote: "Plantar una semilla",
  surco: "Preparar tierra",
  agua: "Regar",
  quitar: "Retirar",
};
const stages = { brote: "regado", regado: "flor" };
for (const {key,label} of varieties) {
  stages[key+"1"] = key+"2";
  stages[key+"2"] = key;
  nombres[key+"1"] = "Brote de " + label.toLowerCase();
  nombres[key+"2"] = label + " regada";
  nombres[key] = label;
}
function harvestArt(item) {
  if (item === "calabaza")
    return `<path d="M47 41Q55 22 67 20" stroke="#476126" stroke-width="8" fill="none"/>
      <path fill="#7ccc45" d="M52 33Q35 5 18 22Q30 41 52 33"/>
      ${[22,36,64,78,50].map(x=>`<ellipse cx="${x}" cy="56" rx="15" ry="${27-Math.abs(x-50)/3}" fill="#ff942b" stroke="#d7631b" stroke-width="3"/>`).join("")}
      <ellipse cx="45" cy="42" rx="4" ry="7" fill="#ffdc73"/>`;
  if (item === "lavanda")
    return [-32,-16,0,16,32].map(a=>`<g transform="rotate(${a} 50 80)">
      <path stroke="#508b48" stroke-width="4" d="M50 80V23"/><path fill="#83bb57" d="M50 80Q26 58 34 51Z"/>
      ${[0,1,2,3,4].map(j=>`<ellipse cx="${j%2?47:53}" cy="${40-7*j}" rx="6" ry="8" fill="${["#53359e","#7046bd","#9659d8","#b880fa","#e6bfff"][j]}"/>`).join("")}</g>`).join("");
  return `<g fill="#66b64a" stroke="#2f723c" stroke-width="2"><path d="M49 76Q-20 39 15 23Q41 16 49 76M48 70Q64-4 91 28Q106 53 48 70M49 64Q8-8 60 8Q88 23 49 64"/></g>
    ${[[30,44],[69,40],[50,57]].map(([x,y])=>`<g transform="translate(${x} ${y})"><path fill="#f54248" stroke="#b82436" stroke-width="2" d="M0 22Q-33-7 0-9Q33-7 0 22"/><path d="M-13-10L0-7L12-12L6-4L12 0L1-3L-6 2L-5-5Z" fill="#b3d746"/><path d="M-6 3h2m8-1h2m-7 8h2" stroke="#fff1a2" stroke-width="3"/></g>`).join("")}`;
}
const fruit = (x, y, color) =>
  `<circle cx="${x}" cy="${y}" r="6" fill="${color}" stroke="#713c2538" stroke-width="2"/><circle cx="${x - 2}" cy="${y - 2}" r="1.8" fill="#fff8"/>`;
function art(item) {
  const tree = ["manzano", "naranjo", "huerto"].includes(item);
  const flower = ["girasol", "flor"].includes(item);
  const color = item === "manzano" ? "#fd5244" : "#ffad25";
  let shape = "";
  const variety = varieties.find(v=>item?.startsWith(v.key));
  if (variety && item !== variety.key) {
    const grown = item.endsWith("2");
    return art(grown ? "regado" : "brote").replace("</svg>",
      `<circle cx="50" cy="${grown ? 46 : 58}" r="6" fill="${{fresa:"#ff5865",lavanda:"#bda2ff",calabaza:"#ffac37"}[variety.key]}"/></svg>`);
  }
  if (variety) shape = harvestArt(item);
  else if (tree)
    shape = `<path d="M44 80L48 37H55L59 80Z" fill="#7a412b"/><path d="M51 63L32 45M52 57L66 38" stroke="#89452e" stroke-width="6"/>
 <g fill="#236647"><circle cx="33" cy="42" r="24"/><circle cx="68" cy="42" r="23"/><circle cx="51" cy="27" r="27"/></g>
 <g fill="#66ab45"><circle cx="31" cy="34" r="20"/><circle cx="65" cy="34" r="21"/><circle cx="48" cy="23" r="22"/></g>
 <ellipse cx="41" cy="15" rx="14" ry="8" fill="#a7d45b"/>${[
   [27, 31],
   [53, 42],
   [71, 26],
   [30, 52],
   [48, 18],
   [75, 48],
 ]
   .map(([x, y]) => fruit(x, y, color))
   .join("")}`;
  else if (flower || item === "brote" || item === "regado")
    shape = `<g transform="translate(50 78) scale(${flower ? 1 : item === "brote" ? 0.45 : 0.7})"><path d="M0 0V-44" stroke="#185137" stroke-width="5"/><path d="M0-6Q-28-4-27-29Q-6-28 0-6M0-13Q2-37 26-36Q26-17 0-13" fill="#80c64e" stroke="#276d3c" stroke-width="2"/>${flower ? Array.from({ length: 10 }, (_, i) => `<ellipse rx="8" ry="14" cy="-67" transform="rotate(${i * 36} 0 -50)" fill="${item === "flor" ? "#ffc0cd" : "#ffcb2d"}"/>`).join("") + '<circle cy="-50" r="15" fill="#763920"/>' : ""}</g>`;
  else if (item === "fuente")
    shape =
      '<ellipse cx="50" cy="68" rx="37" ry="17" fill="#abc0c4"/><ellipse cx="50" cy="64" rx="33" ry="12" fill="#60cdea"/><ellipse class="ondas" cx="50" cy="64" rx="25" ry="8" fill="none" stroke="#e6ffff" stroke-width="3"/><path class="chorro" d="M50 65V29M25 58Q25 20 50 42Q75 20 75 58M50 37Q33 16 35 9M50 38Q57 10 72 8" fill="none" stroke="#b6f7ff" stroke-width="6" stroke-linecap="round"/><g fill="#ecffff"><circle class="gota" cx="26" cy="33" r="4"/><circle class="gota" cx="72" cy="36" r="4"/><circle class="gota" cx="52" cy="19" r="3"/></g>';
  else if (item === "azada")
    shape =
      '<path d="M22 83L72 18" stroke="#743c25" stroke-width="9" stroke-linecap="round"/><path d="M59 9L93 32L79 56L65 32Z" fill="#668591" stroke="#34545b" stroke-width="4"/>';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="79" rx="30" ry="8" fill="#48200630"/>${shape}</svg>`;
}
export async function garden(panel, state, user, buy) {
  const owns = state.compras || [];
  const cost = (key) => moneda + " " + precios[key];
  if (!owns.includes("terreno")) {
    panel.innerHTML = `<section class="campo cerrado"><div class="finca"><span aria-hidden="true">🔒</span><h2 tabindex="-1">Desbloquea tu jardín virtual</h2><p>Tu primera parcela cuesta lo que ganas con tres ejercicios nuevos.</p><button class="btn" ${!user || state.saldo < 15 ? "disabled" : ""}>Desbloquear por ${cost("terreno")}</button><p>${user ? (state.saldo < 15 ? "Te faltan " + (15 - state.saldo) + " Puntos Viva." : "") : "Inicia sesión para comprar y guardar tu jardín."}</p></div></section>`;
    panel.querySelector("button").onclick = () => buy("terreno");
    return;
  }
  if (!panel.querySelector(".valley")) panel.innerHTML =
    '<h2 tabindex="-1">Mi jardín</h2><p role="status">Abriendo tu terreno…</p>';
  let cells;
  try {
    cells = (await leer(user, "jardin")) || {};
  } catch {
    panel.querySelector("[role=status]").textContent =
      "No se pudo leer tu jardín. Vuelve a abrir la pestaña para reintentar.";
    return;
  }
  let tool = owns.includes("azada") ? "surco" : "";
  const ready = ["flor", "girasol", "manzano", "naranjo", "huerto", ...varieties.map(v=>v.key)];
  const water = stages;
  const symbols = {
    surco: "⛏️",
    brote: "🌱",
    agua: "💧",
    cosecha: "🧺",
    quitar: "✕",
    girasol: "🌻",
    manzano: "🍎",
    naranjo: "🍊",
    fuente: "⛲",
  };
  const tools = {
    surco: "Azada",
    brote: "Semilla",
    agua: "Agua",
    cosecha: "Cosechar",
    quitar: "Retirar",
  };
  for (const {key,icon} of varieties) symbols[key+"1"] = icon;
  const costs = [0, 6, 18, 34, 54, 78, 108];
  const milestones = [
    [2, "atraer mariposas"], [3, "sembrar fresas"], [5, "regar todo el jardín"],
    [8, "cultivar calabazas"], [10, "atraer luciérnagas"], [12, "cosechar en grupo"],
    [15, "cultivar lavanda"], [20, "sembrar varios surcos a la vez"],
    [30, "preparar todas las parcelas vacías"],
  ];
  const balance = (map) => (map.vendidas || 0) * 2 - costs[map.ampliacion || 0];
  function draw(note = "", changed = -1, effect = "") {
    const total = cells.cesta || 0;
    const stock = total - (cells.vendidas || 0);
    const size = cells.ampliacion || 0;
    const fee = costs[size + 1] - costs[size];
    const keepOpen = panel.querySelector("details")?.open;
    const position = panel.scrollTop;
    const wasFull =
      document.fullscreenElement === panel ||
      panel.classList.contains("garden-wide");
    const level =
      total >= 30 ? "Valle maestro" : total >= 20 ? "Reserva botánica" :
      total >= 15 ? "Campos de lavanda" : total >= 10
        ? "Valle en flor"
        : total >= 5
          ? "Bosque vivo"
          : total >= 2
            ? "Huerto joven"
            : "Primera siembra";
    const [goal, reward] = milestones.find(([n])=>total<n) || [];
    const hint = !owns.includes("azada") ? "Consigue la azada en la tienda para comenzar."
      : goal ? `Llega a ${goal} cosechas para ${reward}.` : "¡Has desbloqueado todos los cultivos y herramientas!";
    const seeds = ["brote"];
    for (const v of varieties) if (total >= v.goal) {
      seeds.push(v.key+"1");
      tools[v.key+"1"] = v.label;
    }
    const ripe = Object.values(cells).filter(c=>ready.includes(c)).length;
    const space = 12 + size * 4;
    const list = [
      ...Object.keys(tools),
      ...owns.filter((k) => k !== "terreno" && k !== "azada"),
    ];
    const preview = document.createElement("template");
    preview.innerHTML = `<div class="garden-head"><div><h2 tabindex="-1">${level}</h2><p>${hint}</p></div>
      <strong>🧺 ${total} ${total === 1 ? "cosecha" : "cosechas"}${goal ? `<progress aria-label="Progreso de cosechas" value="${total}" max="${goal}"></progress>` : ""}</strong></div>
    <div class="garden-bar">
      <span>🧺 ${stock} en cesta</span><span>🪙 ${balance(cells)} fichas</span>
      <button data-sell ${stock ? "" : "disabled"}>Vender todo · +${stock * 2}</button>
      ${size < costs.length - 1 ? `<button data-expand ${balance(cells) < fee ? "disabled" : ""}>+4 parcelas · ${fee} fichas</button>` : "<span>36 parcelas</span>"}
      <button data-screen aria-pressed="${wasFull}">${wasFull ? "Salir de pantalla completa" : "⛶ Pantalla completa"}</button>
    </div>
    <div class="garden-layout"><div class="campo valley ${effect}">
      <div class="brisa" aria-hidden="true"><svg viewBox="-94 -94 188 188">${[0,90,180,270].map(angle=>`<g transform="rotate(${angle})"><path fill="#fff8df" stroke="#8c5334" stroke-width="4" d="M0 0V-87h24l-6 56H0"/><path stroke="#cc9057" stroke-width="3" d="M0-70h22M0-51h20"/></g>`).join("")}<circle r="12" fill="#e7a753" stroke="#78472c" stroke-width="5"/></svg></div>
      ${total >= 2 ? '<div class="butterfly" aria-hidden="true"><i></i></div>' : ""}
      ${total >= 10 ? '<div class="fireflies" aria-hidden="true"></div>' : ""}
      <div class="parcelas" data-fields="${space}">${Array.from({ length: 12 + size * 4 }, (_, i) => `<button data-cell="${i}" class="${cells[i] ? "arada" : ""} ${i === changed ? "bloom" : ""}" aria-label="Parcela ${i + 1}, ${nombres[cells[i]] || { regado: "brote regado", flor: "flor" }[cells[i]] || "tierra"}">${art(cells[i])}${ready.includes(cells[i]) ? '<span aria-hidden="true">✦</span>' : ""}</button>`).join("")}</div></div>
    <div class="tools-panel"><h3>Herramientas</h3>
      <div class="utensilios">${owns.includes("azada") ? list.map((k) => `<button data-tool="${k}" aria-pressed="${tool === k}"><span aria-hidden="true">${symbols[k]}</span>${tools[k] || nombres[k]}</button>`).join("") : ""}</div>
      <div class="garden-batch">
      ${total >= 5 ? '<button class="btn" data-rain>🌦️ Regar todo</button>' : ""}
      ${total >= 12 ? `<button class="btn" data-batch="pick" ${ripe ? "" : "disabled"}>Cosechar todo (${ripe})</button>` : ""}
      ${total >= 20 ? '<button class="btn" data-batch="plant">Sembrar surcos</button>' : ""}
      ${total >= 30 ? '<button class="btn" data-batch="till">Preparar tierra vacía</button>' : ""}
      </div>
      <p role="status"></p>
      <details class="guide" ${keepOpen ? "open" : ""}><summary>📖 Cómo jugar</summary>
      <ol><li>Compra la azada y prepara un surco.</li><li>Planta una semilla y riégala dos veces. Los árboles y girasoles comprados maduran al plantarlos.</li><li>Usa la cesta en una estrella para cosechar. La fuente decora una parcela.</li><li>Vende cada cosecha por dos fichas del jardín. Amplía tu terreno sin gastar Puntos Viva.</li></ol></details>
    </div></div>
    <section class="seed-book"><h3>Álbum de cultivos</h3>
      <div>${varieties.map(v=>`<article>${art(v.key)}<strong>${v.label}</strong><small>${total<v.goal ? "A las "+v.goal+" cosechas" : "En tu semillero"}</small></article>`).join("")}</div>
      <p>${space} parcelas · ${ripe} para cosechar · ${Object.values(cells).filter(c=>water[c]).length} por regar</p>
    </section>
    <h3>Tienda del jardín</h3><p>Cada compra se puede usar en todas las parcelas.</p>
   <div class="tienda">${Object.keys(precios)
     .slice(1)
     .map(
       (k) =>
         `<button data-buy="${k}" ${owns.includes(k) || state.saldo < precios[k] || (!owns.includes("azada") && k !== "azada") ? "disabled" : ""}>${art(k)}<b>${nombres[k]}</b><span>${owns.includes(k) ? "En tu jardín" : cost(k)}</span></button>`,
     )
     .join("")}</div>`;
    const stage = panel.querySelector(".valley");
    const next = preview.content;
    if (!stage) {
      panel.replaceChildren(next);
    } else {
      // Conserva el paisaje, el vuelo y los cultivos que no cambiaron.
      for (const selector of [".garden-head", ".garden-bar", ".tools-panel", ".tienda", ".seed-book"]) {
        panel.querySelector(selector).replaceWith(next.querySelector(selector));
      }
      for (const selector of [".butterfly", ".fireflies"]) {
        const visitor = next.querySelector(selector);
        if (!visitor) stage.querySelector(selector)?.remove();
        else if (!stage.querySelector(selector)) stage.append(visitor);
      }
      const plot = stage.querySelector(".parcelas");
      plot.dataset.fields = space;
      const tiles = next.querySelectorAll("[data-cell]");
      for (const tile of tiles) {
        const old = plot.children[Number(tile.dataset.cell)];
        if (!old) plot.append(tile);
        else if (old.getAttribute("aria-label") !== tile.getAttribute("aria-label") || tile.classList.contains("bloom"))
          old.replaceWith(tile);
        else old.classList.remove("bloom");
      }
      while (plot.children.length > tiles.length) plot.lastElementChild.remove();
      stage.className = "campo valley";
      if (effect) {
        void stage.offsetWidth;
        stage.classList.add(effect);
      }
    }
    panel.scrollTop = position;
    const screen = panel.querySelector("[data-screen]");
    const screenLabel = () => {
      const button = panel.querySelector("[data-screen]");
      if (!button) return;
      const full =
        document.fullscreenElement === panel ||
        panel.classList.contains("garden-wide");
      button.textContent = full
        ? "Salir de pantalla completa"
        : "⛶ Pantalla completa";
      button.setAttribute("aria-pressed", String(full));
    };
    panel.onfullscreenchange = screenLabel;
    panel.onkeydown = (e) => {
      if (e.key === "Escape") {
        panel.classList.remove("garden-wide");
        screenLabel();
      }
    };
    screen.onclick = async () => {
      if (document.fullscreenElement === panel) await document.exitFullscreen();
      else if (panel.classList.contains("garden-wide"))
        panel.classList.remove("garden-wide");
      else {
        try {
          await panel.requestFullscreen();
        } catch {
          panel.classList.add("garden-wide");
        }
      }
      screenLabel();
    };
    panel.querySelector("[data-sell]").onclick = () =>
      apply(
        (map) => {
          if (!map.cesta || map.cesta <= (map.vendidas || 0)) return;
          map.vendidas = map.cesta;
          return map;
        },
        -1,
        "sold",
      );
    const expand = panel.querySelector("[data-expand]");
    if (expand)
      expand.onclick = () =>
        apply(
          (map) => {
            if ((map.ampliacion || 0) !== size || balance(map) < fee) return;
            map.ampliacion = size + 1;
            return map;
          },
          -1,
          "expand",
        );
    const status = panel.querySelector("[role=status]");
    const tips = {
      surco: "Toca una parcela vacía para preparar la tierra.",
      brote: "Elige un surco para sembrar.",
      agua: "Riega un brote dos veces hasta que florezca.",
      cosecha:
        "Recoge una planta con estrella. El surco quedará listo para sembrar.",
      quitar: "Retira una planta o un surco sin cosechar.",
    };
    for (const v of varieties) tips[v.key+"1"] = "Elige un surco para sembrar " + v.label.toLowerCase() + ". Riega dos veces.";
    const tip = () =>
      tips[tool] ||
      (tool
        ? "Elige un surco para colocar tu compra."
        : "Primero necesitas una azada.");
    status.textContent = note || tip();
    function highlight() {
      for (const tile of panel.querySelectorAll("[data-cell]")) {
        const crop = cells[tile.dataset.cell];
        const eligible = tool === "surco" ? !crop : tool === "agua" ? !!water[crop]
          : tool === "cosecha" ? ready.includes(crop) : tool === "quitar" ? !!crop
          : !!tool && crop === "surco";
        tile.classList.toggle("eligible", eligible);
      }
    }
    highlight();
    panel.querySelectorAll("[data-tool]").forEach(
      (b) =>
        (b.onclick = () => {
          tool = b.dataset.tool;
          highlight();
          for (const btn of panel.querySelectorAll("[data-tool]"))
            btn.setAttribute("aria-pressed", btn === b);
          status.textContent = tip();
        }),
    );
    async function apply(update, i, fx) {
      iniciarAudio();
      const focused = document.activeElement;
      const action = ["sell", "expand", "rain"].find(k => focused?.hasAttribute("data-" + k));
      panel.inert = true;
      try {
        const result = await cambiar(user, "jardin", (current) =>
          update({ ...(current ?? cells) }),
        );
        cells = result.snapshot.val() || {};
        if (!panel.isConnected) return;
        if (result.committed)
          sonar(
            fx === "sold"
              ? "vender"
              : fx === "rain"
                ? "agua"
                : fx === "expand" || fx === "harvest"
                  ? "cosecha"
                  : tool,
          );
        draw(
          result.committed ? "" : "La parcela cambió. Comprueba tu jardín.",
          result.committed ? i : -1,
          result.committed ? fx : "",
        );
      } catch {
        status.textContent = "No se guardó el cambio. Revisa tu conexión.";
      } finally {
        panel.inert = false;
        const target = i >= 0 ? panel.querySelector('[data-cell="' + i + '"]')
          : action && panel.querySelector("[data-" + action + "]");
        if (target && !target.disabled && document.activeElement === document.body)
          target.focus({ preventScroll: true });
      }
    }
    for (const button of panel.querySelectorAll("[data-batch]")) {
      button.onclick = () => {
        const action = button.dataset.batch;
        if (action === "plant" && !seeds.includes(tool)) {
          status.textContent = "Elige primero una semilla, fresa, calabaza o lavanda.";
          return;
        }
        const targets = Array.from({length: space}, (_,i)=>i).filter(i=>
          action === "pick" ? ready.includes(cells[i]) : action === "plant" ? cells[i] === "surco" : !cells[i]);
        if (!targets.length) {
          status.textContent = action === "plant" ? "Prepara surcos con la azada." : "No hay parcelas disponibles.";
          return;
        }
        apply(map=>{
          if (targets.some(i=>map[i] !== cells[i])) return;
          for (const i of targets) map[i] = action === "plant" ? tool : "surco";
          if (action === "pick") map.cesta = (map.cesta || 0) + targets.length;
          return map;
        }, -1, action === "pick" ? "harvest" : "plant");
      };
    }
    const rain = panel.querySelector("[data-rain]");
    if (rain)
      rain.onclick = () => {
        if (!Object.values(cells).some((c) => water[c])) {
          status.textContent = "Siembra primero para aprovechar la lluvia.";
          return;
        }
        apply(
          (map) => {
            for (const key of Object.keys(map))
              if (water[map[key]]) map[key] = water[map[key]];
            return map;
          },
          -1,
          "rain",
        );
      };
    panel
      .querySelectorAll("[data-buy]")
      .forEach((b) => (b.onclick = () => buy(b.dataset.buy)));
    panel.querySelectorAll("[data-cell]").forEach(
      (b) =>
        (b.onclick = async () => {
          const i = b.dataset.cell,
            old = cells[i] || null;
          let next;
          if (tool === "cosecha" && ready.includes(old)) next = "surco";
          else if (tool === "quitar" && old) next = null;
          else if (tool === "surco" && !old) next = "surco";
          else if (tool === "agua") next = water[old];
          else if (old === "surco" && (seeds.includes(tool) || owns.includes(tool)))
            next = tool;
          if (next === undefined) {
            status.textContent = !old ? "Prepara esta parcela con la azada."
              : old === "surco" ? "La tierra está lista. Elige una semilla o una planta."
              : ready.includes(old) ? "¡Ya maduró! Selecciona Cosechar."
              : old === "fuente" ? "Usa Retirar si quieres mover la fuente."
              : ready.includes(water[old]) ? "Riega una vez más para que florezca."
              : "Elige Agua para regar el brote.";
            return;
          }
          const harvest = tool === "cosecha";
          await apply(
            (map) => {
              if ((map[i] || null) !== old) return undefined;
              if (next === null) delete map[i];
              else map[i] = next;
              if (harvest) map.cesta = (map.cesta || 0) + 1;
              return map;
            },
            Number(i),
            harvest ? "picked" : tool === "agua" ? "rain" : "",
          );
        }),
    );
  }
  draw();
}
