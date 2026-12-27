import { recipes, harvestPlan, craft, earnings, productArt } from "./taller.mjs";
import { section as sectionMetric } from "./medicion.js";
import { iniciarAudio, sonar } from "./efectos.js";
import { precios, moneda } from "./avance.mjs";
import { leer, cambiar, horaServidor, serverTimestamp } from "./viva-db.js";
const pausas = { avanceEn: 60000, riegoEn: 15000 };
function espera(map, key) {
  return Math.max(0, Math.ceil(((map[key] || 0) + pausas[key] - horaServidor()) / 1000));
}

// Solo actualiza el botón visible. El reloj no consulta la base de datos cada segundo.
const relojes = new WeakMap();
function cuentaAtras(button, map, key, title) {
  const anterior = relojes.get(button);
  if (anterior && anterior.inicio === map[key]) return;
  if (anterior) clearTimeout(anterior.timer);
  const reloj = { inicio: map[key], label: anterior?.label ?? button.textContent };
  relojes.set(button, reloj);
  function tick() {
    if (!button.isConnected) return;
    const seconds = espera(map, key);
    const text = seconds ? title + " · " + seconds + " s" : reloj.label;
    if (button.disabled !== seconds > 0) button.disabled = seconds > 0;
    if (button.textContent !== text) button.textContent = text;
    if (seconds) reloj.timer = setTimeout(tick, 1000);
  }
  tick();
}
const upgrades = [
  ["compost", "🌱", "Compost", 18, "Las semillas nacen con su primer riego."],
  ["bomba", "💧", "Riego solar", 26, "Riega un nivel al pasar a un día sin lluvia."],
];
const varieties = [
  { key: "zanahoria", label: "Zanahoria", icon: "🥕", goal: 24, color: "#ff8737" },
  { key: "uva", label: "Uvas", icon: "🍇", goal: 36, color: "#a285ff" },
  { key: "sandia", label: "Sandía", icon: "🍉", goal: 48, color: "#99da50" },
  { key: "fresa", label: "Fresa", icon: "🍓", goal: 3 },
  { key: "calabaza", label: "Calabaza", icon: "🎃", goal: 8 },
  { key: "lavanda", label: "Lavanda", icon: "🪻", goal: 15 },
];
varieties.sort((a, b) => a.goal - b.goal);
const trees = { limonero: "#fff061", cerezo: "#e91c47", ciruelo: "#8832ba", peral: "#cfee61" };
const flowers = { tulipan: "#ed5ea0", margarita: "#fffdeb", amapola: "#ff5047", hortensia: "#94b5ff" };
const decor = {
  farol:
    '<path stroke="#363a54" stroke-width="7" d="M50 78V31M33 78H67"/><path d="M27 25L50 7 73 25 64 55H36Z" fill="#ffe079" stroke="#613d36" stroke-width="5"/><circle class="lamp" cx="50" cy="35" r="12" fill="#fffeda"/>',
  estanque:
    '<ellipse cx="50" cy="58" rx="46" ry="27" fill="#75e2f8" stroke="#60858c" stroke-width="7"/><ellipse class="ondas" cx="50" cy="59" rx="32" ry="14" fill="none" stroke="#cfffff" stroke-width="3"/><ellipse cx="32" cy="48" rx="14" ry="8" fill="#4da658"/><path fill="#fd86ad" d="M31 50Q12 45 20 31L29 37 33 23 38 38 46 31Q51 45 31 50"/>',
  refugio:
    '<path fill="#ffd086" stroke="#98502d" stroke-width="5" d="M15 35L50 10 85 35V80H15Z"/><path d="M4 42L50 7 96 42" fill="none" stroke="#bb4c32" stroke-width="12"/><path fill="#5c3c36" d="M35 80V58A15 15 0 0 1 65 58V80"/><circle cx="50" cy="29" r="7" fill="#77d9e0"/>',
  colmena:
    '<path d="M10 77H90M18 63H82M21 49H79M26 35H74M36 21H64" stroke="#ed952a" stroke-width="15" stroke-linecap="round"/><path d="M14 73H86M20 59H80M24 45H76M29 31H71M38 17H62" stroke="#ffdb59" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="63" r="12" fill="#62321d"/><g class="bee"><circle cx="76" cy="16" r="6" fill="white"/><ellipse cx="80" cy="23" rx="9" ry="5" fill="#ffda45" stroke="#342520" stroke-width="3"/></g>',
};
const nombres = {
  barro: "Tierra encharcada · usa la azada",
  limonero: "Limonero",
  cerezo: "Cerezo",
  ciruelo: "Ciruelo",
  peral: "Peral",
  tulipan: "Tulipán",
  margarita: "Margarita",
  amapola: "Amapola",
  hortensia: "Hortensia",
  farol: "Farol",
  estanque: "Estanque",
  refugio: "Refugio",
  colmena: "Colmena",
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
for (const { key, label } of varieties) {
  stages[key + "1"] = key + "2";
  stages[key + "2"] = key;
  nombres[key + "1"] = "Brote de " + label.toLowerCase();
  nombres[key + "2"] = label + " regada";
  nombres[key] = label;
}
function harvestArt(item) {
  if (item === "zanahoria")
    return '<g transform="rotate(28 50 50)"><path d="M50 39L30 17M50 36L50 8M50 39L70 14" stroke="#399538" stroke-width="12" stroke-linecap="round"/><path d="M26 38Q48 19 74 38Q55 118 41 76Z" fill="#ff842a" stroke="#b94f1c" stroke-width="3"/><path d="M32 45h17M48 59h17M40 70h9" stroke="#ffd17c" stroke-width="5"/></g>';
  if (item === "uva")
    return (
      '<path d="M46 34Q44 2 14 11Q21 35 46 34M48 30Q60 4 88 9Q76 38 48 30" fill="#62ac3f"/>' +
      [3, 2, 1]
        .map((count, row) =>
          Array.from(
            { length: count },
            (_, i) =>
              `<circle cx="${50 + (i - (count - 1) / 2) * 24}" cy="${33 + row * 19}" r="14" fill="#9764ce" stroke="#532976" stroke-width="3"/><circle cx="${46 + (i - (count - 1) / 2) * 24}" cy="${29 + row * 19}" r="4" fill="#f0c3ff"/>`,
          ).join(""),
        )
        .join("")
    );
  if (item === "sandia")
    return '<ellipse cx="50" cy="51" rx="42" ry="33" fill="#87d44b" stroke="#29783c" stroke-width="4"/><path d="M48 20Q23 50 48 82M56 20Q81 50 56 82M34 22Q-3 54 34 80M70 24Q103 50 70 78" fill="none" stroke="#318647" stroke-width="7"/>';
  if (item === "calabaza")
    return `<path d="M47 41Q55 22 67 20" stroke="#476126" stroke-width="8" fill="none"/>
      <path fill="#7ccc45" d="M52 33Q35 5 18 22Q30 41 52 33"/>
      ${[22, 36, 64, 78, 50].map((x) => `<ellipse cx="${x}" cy="56" rx="15" ry="${27 - Math.abs(x - 50) / 3}" fill="#ff942b" stroke="#d7631b" stroke-width="3"/>`).join("")}
      <ellipse cx="45" cy="42" rx="4" ry="7" fill="#ffdc73"/>`;
  if (item === "lavanda")
    return [-32, -16, 0, 16, 32]
      .map(
        (a) => `<g transform="rotate(${a} 50 80)">
      <path stroke="#508b48" stroke-width="4" d="M50 80V23"/><path fill="#83bb57" d="M50 80Q26 58 34 51Z"/>
      ${[0, 1, 2, 3, 4].map((j) => `<ellipse cx="${j % 2 ? 47 : 53}" cy="${40 - 7 * j}" rx="6" ry="8" fill="${["#53359e", "#7046bd", "#9659d8", "#b880fa", "#e6bfff"][j]}"/>`).join("")}</g>`,
      )
      .join("");
  return `<g fill="#66b64a" stroke="#2f723c" stroke-width="2"><path d="M49 76Q-20 39 15 23Q41 16 49 76M48 70Q64-4 91 28Q106 53 48 70M49 64Q8-8 60 8Q88 23 49 64"/></g>
    ${[
      [30, 44],
      [69, 40],
      [50, 57],
    ]
      .map(
        ([x, y]) =>
          `<g transform="translate(${x} ${y})"><path fill="#f54248" stroke="#b82436" stroke-width="2" d="M0 22Q-33-7 0-9Q33-7 0 22"/><path d="M-13-10L0-7L12-12L6-4L12 0L1-3L-6 2L-5-5Z" fill="#b3d746"/><path d="M-6 3h2m8-1h2m-7 8h2" stroke="#fff1a2" stroke-width="3"/></g>`,
      )
      .join("")}`;
}
const fruit = (x, y, color) =>
  `<circle cx="${x}" cy="${y}" r="6" fill="${color}" stroke="#713c2538" stroke-width="2"/><circle cx="${x - 2}" cy="${y - 2}" r="1.8" fill="#fff8"/>`;
function art(item) {
  if (item === "barro")
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#613f38" d="M4 60Q8 28 37 40T90 47Q98 72 65 78T4 60"/><ellipse cx="47" cy="57" rx="35" ry="13" fill="#6dbcdc"/><path stroke="#d2f9ff" stroke-width="5" d="M24 54h22m4 7h18"/></svg>';
  const tree = trees[item] || ["manzano", "naranjo", "huerto"].includes(item);
  const flower = flowers[item] || ["girasol", "flor"].includes(item);
  const color = trees[item] || (item === "manzano" ? "#fd5244" : "#ffad25");
  let shape = "";
  const variety = varieties.find((v) => item?.startsWith(v.key));
  if (variety && item !== variety.key) {
    const grown = item.endsWith("2");
    return art(grown ? "regado" : "brote").replace(
      "</svg>",
      `<circle cx="50" cy="${grown ? 46 : 58}" r="6" fill="${{ fresa: "#ff5865", lavanda: "#bda2ff", calabaza: "#ffac37" }[variety.key] || variety.color}"/></svg>`,
    );
  }
  if (decor[item]) shape = decor[item];
  else if (variety) shape = harvestArt(item);
  else if (tree)
    shape = `<path d="M44 80L48 37H55L59 80Z" fill="#7a412b"/><path d="M51 63L32 45M52 57L66 38" stroke="#89452e" stroke-width="6"/>
 <g fill="#236647"><circle cx="33" cy="42" r="24"/><circle cx="68" cy="42" r="23"/><circle cx="51" cy="27" r="27"/></g>
 <g fill="${item === "cerezo" ? "#ef8fa6" : item === "ciruelo" ? "#609878" : "#66ab45"}"><circle cx="31" cy="34" r="20"/><circle cx="65" cy="34" r="21"/><circle cx="48" cy="23" r="22"/></g>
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
    shape = `<g transform="translate(50 78) scale(${flower ? 1 : item === "brote" ? 0.45 : 0.7})"><path d="M0 0V-44" stroke="#185137" stroke-width="5"/><path d="M0-6Q-28-4-27-29Q-6-28 0-6M0-13Q2-37 26-36Q26-17 0-13" fill="#80c64e" stroke="#276d3c" stroke-width="2"/>${flower ? Array.from({ length: 10 }, (_, i) => `<ellipse rx="8" ry="14" cy="-67" transform="rotate(${i * 36} 0 -50)" fill="${flowers[item] || (item === "flor" ? "#ffc0cd" : "#ffcb2d")}"/>`).join("") + '<circle cy="-50" r="15" fill="#763920"/>' : ""}</g>`;
  else if (item === "fuente")
    shape =
      '<ellipse cx="50" cy="68" rx="37" ry="17" fill="#abc0c4"/><ellipse cx="50" cy="64" rx="33" ry="12" fill="#60cdea"/><ellipse class="ondas" cx="50" cy="64" rx="25" ry="8" fill="none" stroke="#e6ffff" stroke-width="3"/><path class="chorro" d="M50 65V29M25 58Q25 20 50 42Q75 20 75 58M50 37Q33 16 35 9M50 38Q57 10 72 8" fill="none" stroke="#b6f7ff" stroke-width="6" stroke-linecap="round"/><g fill="#ecffff"><circle class="gota" cx="26" cy="33" r="4"/><circle class="gota" cx="72" cy="36" r="4"/><circle class="gota" cx="52" cy="19" r="3"/></g>';
  else if (item === "azada")
    shape =
      '<path d="M22 83L72 18" stroke="#743c25" stroke-width="9" stroke-linecap="round"/><path d="M59 9L93 32L79 56L65 32Z" fill="#668591" stroke="#34545b" stroke-width="4"/>';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="79" rx="30" ry="8" fill="#48200630"/>${shape}</svg>`;
}
export async function garden(panel, state, user, buy) {
  panel.classList.add("juego-jardin");
  const sound = (key) => {
    iniciarAudio();
    sonar(key);
  };
  const owns = state.compras || [];
  const cost = (key) => moneda + " " + precios[key];
  if (!owns.includes("terreno")) {
    panel.innerHTML = `<section class="campo cerrado"><div class="finca"><small>JARDÍN VIRTUAL</small><h2 tabindex="-1">Jardín Virtual</h2><p>Cultiva tu huerto, prepara productos en el taller y entrega pedidos para ampliar tu terreno.</p><progress aria-label="Puntos para el terreno" value="${Math.min(15, state.saldo)}" max="15"></progress><button class="btn" ${!user || state.saldo < 15 ? "disabled" : ""}>Desbloquear por ${cost("terreno")}</button><p>${user ? (state.saldo < 15 ? "Te faltan " + (15 - state.saldo) + " Puntos Viva." : "") : "Inicia sesión para comprar y guardar tu jardín."}</p></div></section>`;
    panel.querySelector("button").onclick = () => {
      sound("expand");
      return buy("terreno");
    };
    return;
  }
  if (!panel.querySelector(".valley"))
    panel.innerHTML = '<h2 tabindex="-1">Jardín Virtual</h2><p role="status">Abriendo tu terreno…</p>';
  let cells;
  try {
    cells = (await leer(user, "jardin")) || {};
  } catch {
    panel.querySelector("[role=status]").textContent =
      "No se pudo leer tu jardín. Vuelve a abrir la pestaña para reintentar.";
    return;
  }
  let tool = owns.includes("azada") ? "auto" : "";
  let chosen = "brote";
  let target = null;
  let drawer = "semillas";
  const ready = [
    "flor",
    "girasol",
    "manzano",
    "naranjo",
    "huerto",
    ...varieties.map((v) => v.key),
    ...Object.keys(trees),
    ...Object.keys(flowers),
  ];
  const water = stages;
  // Iconos Lucide 0.468.0. Licencia en public/vendor/jardin.
  const symbols = {
    auto: '<svg viewBox="0 0 24 24"><path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72" />  <path d="m14 7 3 3" />  <path d="M5 6v4" />  <path d="M19 14v4" />  <path d="M10 2v2" />  <path d="M7 8H3" />  <path d="M21 16h-4" />  <path d="M11 3H9" /></svg>',
    surco:
      '<svg viewBox="0 0 24 24"><path d="M14.531 12.469 6.619 20.38a1 1 0 1 1-3-3l7.912-7.912" />  <path d="M15.686 4.314A12.5 12.5 0 0 0 5.461 2.958 1 1 0 0 0 5.58 4.71a22 22 0 0 1 6.318 3.393" />  <path d="M17.7 3.7a1 1 0 0 0-1.4 0l-4.6 4.6a1 1 0 0 0 0 1.4l2.6 2.6a1 1 0 0 0 1.4 0l4.6-4.6a1 1 0 0 0 0-1.4z" />  <path d="M19.686 8.314a12.501 12.501 0 0 1 1.356 10.225 1 1 0 0 1-1.751-.119 22 22 0 0 0-3.393-6.319" /></svg>',
    agua: '<svg viewBox="0 0 24 24"><path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z" />  <path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97" /></svg>',
    cosecha:
      '<svg viewBox="0 0 24 24"><path d="m15 11-1 9" />  <path d="m19 11-4-7" />  <path d="M2 11h20" />  <path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4" />  <path d="M4.5 15.5h15" />  <path d="m5 11 4-7" />  <path d="m9 11 1 9" /></svg>',
    quitar:
      '<svg viewBox="0 0 24 24"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" />  <path d="M22 21H7" />  <path d="m5 11 9 9" /></svg>',
  };
  const tools = {
    surco: "Azada",
    brote: "Semilla",
    agua: "Agua",
    cosecha: "Cosechar",
    quitar: "Retirar",
  };
  const costs = [0, 6, 18, 34, 54, 78, 108, 142, 180, 222];
  const milestones = [
    [2, "atraer mariposas"],
    [3, "sembrar fresas"],
    [5, "regar todo el jardín"],
    [8, "cultivar calabazas"],
    [10, "atraer luciérnagas"],
    [12, "cosechar en grupo"],
    [15, "cultivar lavanda"],
    [20, "sembrar varios surcos a la vez"],
    [24, "sembrar zanahorias"],
    [30, "preparar todas las parcelas vacías"],
    [36, "cultivar uvas"],
    [48, "cultivar sandías"],
  ];
  const orders = [
    ["Ramo para la biblioteca", "flor", 2],
    ["Merienda de fresas", "fresa", 3],
    ["Mercado de otoño", "calabaza", 4],
    ["Jardín aromático", "lavanda", 5],
    ["Fiesta de la primavera", "flor", 6],
    ["Sopa de la huerta", "zanahoria", 4],
    ["Vendimia escolar", "uva", 5],
    ["Picnic del valle", "sandia", 6],
  ];
  const price = 24;
  const forecast = ["☀️ Soleado", "🌦️ Lluvia suave", "⛈️ Lluvia fuerte", "🌤️ Despejado"];
  const wet = (c) => c === "regado" || varieties.some((v) => c === v.key + "2");
  let section = "";
  let shopTab = "goods";
  const menus = {
    ".pack": "Mochila",
    ".delivery": "Pedidos",
    ".workshop": "Taller",
    ".seed-book": "Álbum",
    ".garden-market": "Tienda",
    ".guide": "Cómo jugar",
    ".island": "Mi isla",
  };
  const labelFor = (key) => (key === "flor" ? "Flor" : nombres[key]);

  const selectedSeed = () => (chosen === "brote" ? "Flor" : tools[chosen]);
  const balance = (map) =>
    (map.pedidos || 0) * 6 +
    (map.vendidas || 0) * 2 +
    earnings(map) +
    (map.premioIsla ? 6 : 0) +
    6 * (map.rutas || 0) - // Conservar las fichas de partidas antiguas.
    upgrades.reduce((sum, [key, , , fee]) => sum + (map[key] ? fee : 0), 0) -
    costs[map.ampliacion || 0] -
    (map.cubierta ? price : 0);
  function draw(note = "", changed = -1, effect = "") {
    const total = cells.cesta || 0;
    const delivered = cells.pedidos || 0;
    const [order, product, needed] = orders[delivered % orders.length];
    const required = varieties.find((v) => v.key === product)?.goal || 0;
    const tracked = recipes.find((r) => r.id === target);
    const plan = tracked && harvestPlan(cells, tracked);
    const totalMade = Object.values(cells.taller || {}).reduce((a, b) => a + b, 0);
    const completed = recipes.filter((r) => cells.taller?.[r.id]).length;
    const reserved = new Set(plan?.selected);
    const available = Object.keys(cells).filter((i) => cells[i] === product && !reserved.has(+i)).length;
    const day = cells.dia || 0;
    const sky = day % forecast.length;
    const tomorrow = (sky + 1) % forecast.length;
    const danger = tomorrow === 2 && !cells.cubierta;
    const risk = Object.values(cells).filter(wet).length;
    const fountain = Object.values(cells).includes("fuente");
    const stock = total - (cells.vendidas || 0);
    const size = cells.ampliacion || 0;
    const fee = costs[size + 1] - costs[size];
    const dialogScroll = panel.querySelector(".farm-scroll")?.scrollTop || 0;
    const position = panel.scrollTop;
    const wasFull = document.fullscreenElement === panel || panel.classList.contains("garden-wide");
    const level =
      total >= 30
        ? "Valle maestro"
        : total >= 20
          ? "Reserva botánica"
          : total >= 15
            ? "Campos de lavanda"
            : total >= 10
              ? "Valle en flor"
              : total >= 5
                ? "Bosque vivo"
                : total >= 2
                  ? "Huerto joven"
                  : "Primera siembra";
    const [goal, reward] = milestones.find(([n]) => total < n) || [];
    const hint = !owns.includes("azada")
      ? "Consigue la azada en la tienda para comenzar."
      : goal
        ? `Llega a ${goal} cosechas para ${reward}.`
        : "¡Has desbloqueado todos los cultivos y herramientas!";
    const seeds = ["brote"];
    for (const v of varieties)
      if (total >= v.goal) {
        seeds.push(v.key + "1");
        tools[v.key + "1"] = v.label;
      }
    const ripe = Object.values(cells).filter((c) => ready.includes(c)).length - reserved.size;
    const space = 12 + size * 4;
    const list = [...seeds, ...owns.filter((k) => k !== "terreno" && k !== "azada")];
    const toolButton = (k) =>
      `<button data-tool="${k}" aria-pressed="${tool === k}"><span aria-hidden="true">${list.includes(k) ? art(k === "brote" ? "flor" : seeds.includes(k) ? k.slice(0, -1) : k) : symbols[k]}</span>${k === "auto" ? "Multiuso" : tools[k] || nombres[k]}</button>`;
    const filter = panel.querySelector(".garden-market select")?.value || "todo";
    const preview = document.createElement("template");
    preview.innerHTML = `<div class="garden-head"><div><small>JARDÍN VIRTUAL · DÍA ${day + 1}</small><h2 tabindex="-1">${level}</h2></div>
      <div class="wallet"><span>🧺 ${stock} en cesta</span><span>🪙 ${balance(cells)} fichas</span>
      <button data-go=".guide" aria-label="Cómo jugar">?</button>
      <button data-screen aria-pressed="${wasFull}" aria-label="Pantalla completa">⛶</button></div></div>
    <nav class="garden-links" aria-label="Menús del jardín">
      <button data-go=".pack"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />  <path d="M8 10h8" />  <path d="M8 18h8" />  <path d="M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6" />  <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" /></svg>Mochila</button>
      <button data-go=".workshop"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9" />  <path d="m18 15 4-4" />  <path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5" /></svg>Taller</button>
      <button data-go=".delivery"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />  <path d="M12 22V12" />  <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7" />  <path d="m7.5 4.27 9 5.15" /></svg>Pedidos</button>
      <button data-go=".seed-book"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 7v14" />  <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" /></svg>Álbum</button>
      <button data-go=".island"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0Z" />  <path d="M7 16v6" />  <path d="M13 19v3" />  <path d="M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5" /></svg>Isla</button>
      <button data-go=".garden-market"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7" />  <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />  <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4" />  <path d="M2 7h20" />  <path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7" /></svg>Tienda</button>
    </nav>
    <div class="garden-layout">
<div class="campo valley ${effect}">
<div class="meadow" aria-hidden="true"></div>
      <div class="brisa" aria-hidden="true"><svg viewBox="-94 -94 188 188">${[0, 90, 180, 270].map((angle) => `<g transform="rotate(${angle})"><path fill="#fff8df" stroke="#8c5334" stroke-width="4" d="M0 0V-87h24l-6 56H0"/><path stroke="#cc9057" stroke-width="3" d="M0-70h22M0-51h20"/></g>`).join("")}<circle r="12" fill="#e7a753" stroke="#78472c" stroke-width="5"/></svg></div>
      ${total >= 2 ? '<div class="butterfly" aria-hidden="true"><i></i></div>' : ""}
      ${total >= 10 ? '<div class="fireflies" aria-hidden="true"></div>' : ""}
      <div class="parcelas" data-fields="${space}">${Array.from({ length: 12 + size * 4 }, (_, i) => `<button data-cell="${i}" class="${cells[i] ? "arada" : ""} ${i === changed ? "bloom" : ""}" aria-label="Parcela ${i + 1}, ${nombres[cells[i]] || { regado: "brote regado", flor: "flor" }[cells[i]] || "tierra"}">${art(cells[i])}${ready.includes(cells[i]) ? '<span aria-hidden="true">✦</span>' : ""}</button>`).join("")}</div></div>
    <div class="tools-panel">
      <div class="forecast sky-${sky}"><div><strong>${forecast[sky]}</strong><span>Mañana · ${forecast[tomorrow]}</span></div>
        <button class="btn" data-day>Avanzar día →</button>
        ${danger && risk ? `<p>La tormenta dañará ${risk} brotes húmedos. Riégalos o instala la cubierta.</p>` : ""}</div>
      <div class="field-goal">
      ${
        tracked
          ? `<small>EN PREPARACIÓN</small><b>${tracked.name}</b><p>${
              plan.complete
                ? "¡Listo! Abre el taller para elaborar."
                : plan.needs
                    .filter((v) => v.missing)
                    .map((v) => labelFor(v.key) + " × " + v.missing)
                    .join(" · ") + " pendientes"
            }</p><button data-untrack aria-label="Dejar de seguir receta">×</button>`
          : `<b>${total} cosechas</b><p>${hint}</p>${goal ? `<progress aria-label="Progreso de cosechas" value="${total}" max="${goal}"></progress>` : ""}`
      }
      </div>
      <h3>Herramientas</h3>
      ${
        owns.includes("azada")
          ? `<div class="utensilios basic">${["auto", "surco", "agua", "cosecha", "quitar"].map(toolButton).join("")}</div>
          <button class="seed-choice" data-bag>${art(chosen === "brote" ? "flor" : chosen.slice(0, -1))}<span><small>SEMILLA ACTIVA</small><b>${selectedSeed()}</b></span><span>Cambiar ›</span></button>`
          : `<button class="btn" data-shop>Conseguir azada · ${cost("azada")}</button>`
      }
      <p role="status"></p>
      <div class="garden-batch">
      ${fountain || total >= 5 ? `<button class="btn" data-rain>${fountain ? "⛲ Fuente · " : "💧 "}Regar todo</button>` : ""}
      ${total >= 12 ? `<button class="btn" data-batch="pick" ${ripe ? "" : "disabled"}>Cosechar todo (${ripe})</button>` : ""}
      ${total >= 20 ? '<button class="btn" data-batch="plant">Sembrar surcos</button>' : ""}
      ${total >= 30 ? '<button class="btn" data-batch="till">Preparar tierra vacía</button>' : ""}
      </div>
<div class="garden-actions"><button data-sell ${stock ? "" : "disabled"}>Vender · +${stock * 2}</button>
${size < costs.length - 1 ? `<button data-expand ${balance(cells) < fee ? "disabled" : ""}>+4 parcelas · ${fee} fichas</button>` : "<span>48 parcelas</span>"}</div>
    </div></div>
    <dialog class="farm-dialog" aria-labelledby="farm-title">
      <div class="farm-heading"><div><small>JARDÍN VIRTUAL</small><h2 id="farm-title"></h2></div><button data-close aria-label="Cerrar y volver al jardín" autofocus>×</button></div>
      <div class="farm-scroll">
        <section class="island"></section>
        <section class="guide"><p>Con Multiuso, toca varias veces una parcela para arar, sembrar, regar y cosechar. Elige otra semilla en la mochila y vuelve a Multiuso para usarla. Deja plantas maduras en la tierra para los pedidos.</p>
      <ol><li>Compra la azada y prepara un surco.</li><li>Planta una semilla y riégala dos veces. Los árboles y girasoles comprados maduran al plantarlos.</li><li>Usa la cesta en una estrella para cosechar. En el taller, combina cultivos maduros antes de cosechar. Coloca la fuente y tócala para regar todo desde el principio. Para moverla, usa Retirar.</li><li>La lluvia suave riega una vez. La lluvia fuerte arruina los brotes ya húmedos y encharca el terreno. Recupéralo con la azada. La cubierta evita el daño. Puedes avanzar un día cada 60 segundos. La fuente y Regar todo comparten una pausa de 15 segundos. Puedes regar a mano en cualquier momento.</li><li>Vende cada cosecha por dos fichas del jardín. Amplía tu terreno sin gastar Puntos Viva.</li></ol></section>
        <section class="pack">      <div class="shelf"><button data-shelf="semillas" aria-pressed="${drawer === "semillas"}">Semillas</button><button data-shelf="compras" aria-pressed="${drawer === "compras"}">Mis compras</button></div>
      <div class="utensilios seeds">${list.map(toolButton).join("")}</div><p class="no-items">La tienda tiene árboles, flores y adornos para tu jardín.</p><p>Selecciona un objeto para usarlo en tu terreno. Cada compra es permanente.</p></section>
        <section class="workshop">
         <p>Prepara y vende productos directamente con plantas maduras. Deja los ingredientes en las parcelas hasta elaborar.</p>
         <div class="recipes">${recipes
           .map((r) => {
             const { needs, complete, value } = harvestPlan(cells, r);
             const unlock = Math.max(
               ...needs.map((v) => varieties.find((item) => item.key === v.key)?.goal || 0),
             );
             return `<article>${productArt(r)}<div><strong>${r.name}</strong><small>${cells.taller?.[r.id] || 0} elaborados · +${value} fichas</small></div>
           <div class="ingredients">${needs.map((v) => `<span class="${v.missing ? "" : "enough"}">${art(v.key)}${labelFor(v.key)} ${v.amount - v.missing}/${v.amount}</span>`).join("")}</div>
           <button class="btn" ${complete ? "data-craft" : "data-track"}="${r.id}" ${total < unlock ? "disabled" : ""}>${total < unlock ? "A las " + unlock + " cosechas" : complete ? "Elaborar y vender" : "Seguir receta"}</button></article>`;
           })
           .join("")}</div>
        </section>
    <section class="delivery cv-note">
      ${art(product)}<div><p class="eyebrow">PEDIDO ${delivered + 1} · BONO DE 6 FICHAS</p><h3>${order}</h3>
      <p>${total < required ? "Desbloquea este cultivo al llegar a " + required + " cosechas." : "Deja las plantas maduras en la tierra y entrégalas aquí. Se sumarán a tu cesta. Las plantas con rombo se reservan para el taller."}</p><progress value="${Math.min(available, needed)}" max="${needed}" aria-label="Avance del pedido"></progress>
      <strong>${nombres[product] || "Flor"} · ${Math.min(needed, available)} de ${needed} listas</strong></div>
      <button class="btn" data-deliver ${available < needed ? "disabled" : ""}>Entregar pedido</button>
    </section>
    <section class="seed-book"><h3>Cultivos desbloqueados</h3><p>${total} cosechas · ${delivered} pedidos · ${totalMade} productos</p>
      <div>${varieties.map((v) => `<article>${art(v.key)}<strong>${v.label}</strong><small>${total < v.goal ? "A las " + v.goal + " cosechas" : "En tu semillero"}</small></article>`).join("")}</div>
      <p>${space} parcelas · ${ripe} para cosechar · ${Object.values(cells).filter((c) => water[c]).length} por regar</p>
    <h3>Recetario · ${completed}/${recipes.length}</h3>
    <div>${recipes.map((r) => `<article class="${cells.taller?.[r.id] ? "" : "undiscovered"}">${productArt(r)}<strong>${r.name}</strong><small>${cells.taller?.[r.id] || 0} elaborados</small></article>`).join("")}</div></section>
    <section class="garden-market">
    <div class="shelf"><button data-shop-tab="goods">Catálogo · ${state.saldo} PV</button><button data-shop-tab="upgrades">Mejoras · ${balance(cells)} fichas</button></div>
    <div data-stock="upgrades">
    <div class="canopy"><span aria-hidden="true">🛡️</span><div><strong>Cubierta de lluvia</strong><p>Protección permanente para todas las parcelas, incluso las futuras.</p></div>
    <button class="btn" data-cover ${cells.cubierta || balance(cells) < price ? "disabled" : ""}>${cells.cubierta ? "Instalada" : "Comprar · " + price + " fichas"}</button></div>
    <div class="upgrades">${upgrades.map(([key, icon, title, fee, desc]) => `<article><b>${icon} ${title}</b><p>${desc}</p><button class="btn" data-upgrade="${key}" ${cells[key] || balance(cells) < fee ? "disabled" : ""}>${cells[key] ? "En uso" : fee + " fichas"}</button></article>`).join("")}</div>
</div><div data-stock="goods"><p>Los Puntos Viva se ganan practicando en el aula. Tus compras son permanentes.</p>    <label>Mostrar <select><option value="todo">Todo</option><option value="frutas">Frutales</option><option value="flores">Flores</option><option value="adornos">Decoración</option><option value="disponibles">A mi alcance</option></select></label>
   <div class="tienda">${Object.keys(precios)
     .slice(1)
     .map(
       (k) =>
         `<button data-buy="${k}" ${owns.includes(k) || state.saldo < precios[k] || (!owns.includes("azada") && k !== "azada") ? "disabled" : ""}>${art(k)}<b>${nombres[k]}</b><span>${owns.includes(k) ? "En tu jardín" : cost(k)}</span></button>`,
     )
     .join(
       "",
     )}</div><p class="empty-market" hidden>No hay compras disponibles con este filtro.</p></div></section></div><div class="farm-notice" role="status"></div></dialog>`;
    const stage = panel.querySelector(".valley");
    const next = preview.content;
    if (!stage) {
      panel.replaceChildren(next);
    } else {
      // Conserva el paisaje, el vuelo y los cultivos que no cambiaron.
      // El pronóstico permanece montado para no reiniciar el botón ni su cuenta atrás.
      const weather = panel.querySelector(".forecast");
      const incoming = next.querySelector(".forecast");
      if (weather.className !== incoming.className) {
        weather.className = incoming.className;
        weather.firstElementChild.replaceWith(incoming.firstElementChild);
      }
      const warning = weather.querySelector("p");
      const updated = incoming.querySelector("p");
      if (warning?.textContent !== updated?.textContent) {
        warning?.remove();
        if (updated) weather.append(updated);
      }
      while (weather.nextSibling) weather.nextSibling.remove();
      weather.after(...Array.from(incoming.parentElement.children).slice(1));
      for (const selector of [".garden-head", ".farm-scroll"]) {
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
        else if (
          old.getAttribute("aria-label") !== tile.getAttribute("aria-label") ||
          tile.classList.contains("bloom")
        )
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
    const valley = panel.querySelector(".valley");
    valley.dataset.sky = sky;
    const modal = panel.querySelector(".farm-dialog");
    const closeButton = modal.querySelector("[data-close]");
    let island, newerGarden;
    function closeMenu() {
      if (!modal.open || modal.inert) return;
      if (
        section === ".island" &&
        modal.querySelector(".island[data-dirty]") &&
        !confirm("Hay cambios sin guardar. ¿Salir y descartarlos?")
      )
        return;
      section = "";
      island?.abort();
      modal.querySelector(".island").removeAttribute("data-dirty");
      modal.close();
      if (newerGarden) {
        cells = newerGarden;
        draw("Se cargó el jardín actualizado en la otra ventana.");
      }
    }
    function displayMenu(key) {
      section = key;
      for (const selector of Object.keys(menus)) modal.querySelector(selector).hidden = key !== selector;
      modal.querySelector("h2").textContent = menus[key];
      modal.querySelector(".farm-notice").textContent = "";
      if (!modal.open) modal.showModal();
      if (key === ".island") {
        const host = modal.querySelector(key);
        island = new AbortController();
        const { signal } = island;
        host.textContent = "Preparando la isla…";
        const notice = modal.querySelector(".farm-notice");
        async function saveIsland(layout, complete) {
          if (modal.inert || signal.aborted || newerGarden) return;
          if (!navigator.onLine) {
            notice.textContent = "Estás sin conexión. Vuelve a pulsar Guardar cuando recuperes internet.";
            return;
          }
          modal.inert = true;
          notice.textContent = "Guardando la isla…";
          try {
            const result = await cambiar(user, "jardin", (current) => {
              const map = { ...(current ?? cells) };
              if (map.isla !== cells.isla && map.isla !== layout) return;
              map.isla = layout;
              if (complete) map.premioIsla = true;
              return map;
            });
            if (signal.aborted || !panel.isConnected) return;
            if (!result.committed) {
              newerGarden = result.snapshot.val() || {};
              host.querySelector("[data-keep]").disabled = true;
              notice.textContent =
                "Tu isla cambió en otra ventana. Vuelve a abrirla para cargar el diseño más reciente.";
              return;
            }
            const saved = result.snapshot.val();
            const won = !cells.premioIsla && saved.premioIsla;
            cells = saved;
            host.removeAttribute("data-dirty");
            modal.inert = false;
            closeMenu();
            sonar("expand");
            draw(won ? "¡Isla completada! Ganaste 6 fichas para tu jardín." : "Tu isla está guardada.");
          } catch {
            notice.textContent = "No se pudo guardar. Revisa tu conexión y vuelve a pulsar Guardar.";
          } finally {
            modal.inert = false;
          }
        }
        import("./isla.js")
          .then(({ build }) => build(host, cells, signal, saveIsland))
          .catch(() => {
            if (signal.aborted) return;
            host.innerHTML = 'No se pudo cargar la isla. <button class="btn">Reintentar</button>';
            host.querySelector("button").onclick = () => {
              island.abort();
              displayMenu(key);
            };
          });
      }
      modal.querySelector(".farm-scroll").scrollTop = 0;
    }
    closeButton.onclick = closeMenu;
    modal.oncancel = (e) => {
      e.preventDefault();
      closeMenu();
    };
    modal.onclick = (e) => {
      if (e.target !== modal) return;
      const rect = modal.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      )
        closeMenu();
    };
    if (section) {
      displayMenu(section);
      modal.querySelector(".farm-scroll").scrollTop = dialogScroll;
    } else closeMenu();
    function showShop(tab) {
      shopTab = tab;
      modal.querySelectorAll("[data-stock]").forEach((n) => (n.hidden = n.dataset.stock !== tab));
      modal
        .querySelectorAll("[data-shop-tab]")
        .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.shopTab === tab)));
    }
    showShop(shopTab);
    modal
      .querySelectorAll("[data-shop-tab]")
      .forEach((b) => (b.onclick = () => showShop(b.dataset.shopTab)));
    modal.querySelectorAll("[data-track]").forEach(
      (b) =>
        (b.onclick = () => {
          target = b.dataset.track;
          closeMenu();
          draw("Los rombos indican qué plantas quedan reservadas para el taller.");
        }),
    );
    const stop = panel.querySelector("[data-untrack]");
    if (stop)
      stop.onclick = () => {
        target = null;
        draw();
      };
    modal.querySelectorAll("[data-craft]").forEach(
      (b) =>
        (b.onclick = () => {
          const recipe = recipes.find((r) => r.id === b.dataset.craft);
          const value = harvestPlan(cells, recipe).value;
          apply(
            (map) => craft(map, recipe),
            -1,
            "harvest",
            recipe.name + " · +" + value + " fichas",
            recipe.id,
          );
        }),
    );
    for (const [key, , , fee] of upgrades) {
      panel.querySelector('[data-upgrade="' + key + '"]').onclick = () =>
        apply(
          (map) => {
            if (map[key] || balance(map) < fee) return;
            map[key] = true;
            return map;
          },
          -1,
          "cover",
        );
    }
    function shelf(value) {
      drawer = value;
      panel
        .querySelectorAll("[data-shelf]")
        .forEach((b) => b.setAttribute("aria-pressed", b.dataset.shelf === drawer));
      panel
        .querySelectorAll(".seeds button")
        .forEach((b) => (b.hidden = seeds.includes(b.dataset.tool) !== (drawer === "semillas")));
      const empty = panel.querySelector(".no-items");
      if (empty) empty.hidden = !!panel.querySelector(".seeds button:not([hidden])");
    }
    shelf(drawer);
    panel.querySelectorAll("[data-shelf]").forEach(
      (b) =>
        (b.onclick = () => {
          sound("tap");
          shelf(b.dataset.shelf);
        }),
    );
    const bag = panel.querySelector("[data-bag]");
    if (bag)
      bag.onclick = () => {
        shelf("semillas");
        displayMenu(".pack");
      };
    const shop = panel.querySelector("[data-shop]");
    if (shop) shop.onclick = () => panel.querySelector('[data-go=".garden-market"]').click();
    for (const tile of valley.querySelectorAll("[data-cell]")) {
      const item = cells[tile.dataset.cell];
      tile.classList.toggle("ingredient", plan?.selected.includes(Number(tile.dataset.cell)) || false);
      tile.classList.toggle("at-risk", danger && wet(item));
      if (item === "fuente") tile.setAttribute("aria-label", "Fuente · Regar todo");
    }
    panel.scrollTop = position;
    const screen = panel.querySelector("[data-screen]");
    const screenLabel = () => {
      const button = panel.querySelector("[data-screen]");
      if (!button) return;
      const full = document.fullscreenElement === panel || panel.classList.contains("garden-wide");
      button.setAttribute("aria-label", full ? "Salir de pantalla completa" : "Pantalla completa");
      button.title = button.getAttribute("aria-label");
      button.textContent = full ? "↙" : "⛶";
      button.setAttribute("aria-pressed", String(full));
    };
    screenLabel();
    panel.onfullscreenchange = screenLabel;
    panel.onkeydown = (e) => {
      if (e.key === "Escape" && !modal.open) {
        panel.classList.remove("garden-wide");
        screenLabel();
      }
    };
    screen.onclick = async () => {
      sound("tap");
      if (document.fullscreenElement === panel) await document.exitFullscreen();
      else if (panel.classList.contains("garden-wide")) panel.classList.remove("garden-wide");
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
    const status = panel.querySelector(".tools-panel [role=status]");
    const tips = {
      auto:
        "Toca una parcela para avanzar un paso. Semilla activa: " +
        (chosen === "brote" ? "flor" : tools[chosen]) +
        ".",
      surco: "Toca una parcela vacía para preparar la tierra.",
      brote: "Elige un surco para sembrar.",
      agua: "Riega un brote dos veces hasta que florezca.",
      cosecha: "Recoge una planta con estrella. El surco quedará listo para sembrar.",
      quitar: "Retira una planta o un surco sin cosechar.",
    };
    for (const v of varieties)
      tips[v.key + "1"] = "Elige un surco para sembrar " + v.label.toLowerCase() + ". Riega dos veces.";
    const tip = () =>
      tips[tool] || (tool ? "Elige un surco para colocar tu compra." : "Primero necesitas una azada.");
    const flooded = Object.values(cells).filter((c) => c === "barro").length;
    status.textContent =
      note || (flooded ? "Parcelas encharcadas: " + flooded + ". Usa la azada para drenarlas." : tip());
    if (note && section) modal.querySelector(".farm-notice").textContent = note;
    function highlight() {
      for (const tile of panel.querySelectorAll("[data-cell]")) {
        const crop = cells[tile.dataset.cell];
        const eligible =
          tool === "auto"
            ? ready.includes(crop)
            : tool === "surco"
              ? !crop || crop === "barro"
              : tool === "agua"
                ? !!water[crop]
                : tool === "cosecha"
                  ? ready.includes(crop)
                  : tool === "quitar"
                    ? !!crop
                    : !!tool && crop === "surco";
        tile.classList.toggle("eligible", eligible);
      }
    }
    highlight();
    panel.querySelectorAll("[data-tool]").forEach(
      (b) =>
        (b.onclick = () => {
          sound("tap");
          tool = b.dataset.tool;
          if (seeds.includes(tool)) {
            chosen = tool;
            if (bag)
              bag.innerHTML =
                art(chosen === "brote" ? "flor" : chosen.slice(0, -1)) +
                "<span><small>SEMILLA ACTIVA</small><b>" +
                selectedSeed() +
                "</b></span><span>Cambiar ›</span>";
          }
          closeMenu();
          highlight();
          for (const btn of panel.querySelectorAll("[data-tool]"))
            btn.setAttribute("aria-pressed", btn === b);
          status.textContent = tip();
        }),
    );
    const sow = (map, seed) => (map.compost && water[seed] ? water[seed] : seed);
    async function apply(update, i, fx, success = "", crafted = null) {
      iniciarAudio();
      const focused = document.activeElement;
      const action = ["sell", "expand", "rain", "day", "cover"].find((k) =>
        focused?.hasAttribute("data-" + k),
      );
      const oldTotal = cells.cesta || 0;
      if (panel.inert) return;
      panel.inert = true;
      modal.inert = true;
      try {
        const result = await cambiar(user, "jardin", (current) => update({ ...(current ?? cells) }));
        cells = result.snapshot.val() || {};
        if (!panel.isConnected) return;
        if (result.committed && crafted === target) target = null;
        if (result.committed)
          sonar(
            ["cover", "storm", "sun", "expand", "plant", "harvest"].includes(fx)
              ? fx
              : fx === "sold"
                ? "vender"
                : fx === "rain"
                  ? "agua"
                  : fx === "picked"
                    ? "cosecha"
                    : tool,
          );
        const unlocks = milestones.filter(([n]) => n > oldTotal && n <= cells.cesta);
        const news = unlocks.length
          ? "¡Ya puedes " + unlocks.map(([, name]) => name).join(", ") + "!"
          : "";
        draw(
          result.committed
            ? [success, news].filter(Boolean).join(" · ")
            : "La parcela cambió. Comprueba tu jardín.",
          result.committed ? i : -1,
          result.committed ? fx : "",
        );
      } catch {
        const notice = modal.open ? modal.querySelector(".farm-notice") : status;
        notice.textContent = "No se guardó el cambio. Revisa tu conexión.";
      } finally {
        panel.inert = false;
        modal.inert = false;
        if (modal.open) {
          closeButton.focus({ preventScroll: true });
          return;
        }
        const target =
          i >= 0
            ? panel.querySelector('[data-cell="' + i + '"]')
            : action && panel.querySelector("[data-" + action + "]");
        if (target && !target.disabled && document.activeElement === document.body)
          target.focus({ preventScroll: true });
      }
    }
    for (const button of panel.querySelectorAll("[data-batch]")) {
      button.onclick = () => {
        const action = button.dataset.batch;
        if (action === "plant" && !seeds.includes(tool) && tool !== "auto") {
          status.textContent = "Elige primero un cultivo de la pestaña Semillas.";
          return;
        }
        const targets = Array.from({ length: space }, (_, i) => i).filter((i) =>
          action === "pick"
            ? ready.includes(cells[i]) && !reserved.has(i)
            : action === "plant"
              ? cells[i] === "surco"
              : !cells[i],
        );
        if (!targets.length) {
          status.textContent =
            action === "plant" ? "Prepara surcos con la azada." : "No hay parcelas disponibles.";
          return;
        }
        apply(
          (map) => {
            if (targets.some((i) => map[i] !== cells[i])) return;
            for (const i of targets)
              map[i] = action === "plant" ? sow(map, tool === "auto" ? chosen : tool) : "surco";
            if (action === "pick") map.cesta = (map.cesta || 0) + targets.length;
            return map;
          },
          -1,
          action === "pick" ? "harvest" : "plant",
        );
      };
    }
    const market = panel.querySelector(".garden-market select");
    market.addEventListener("change", () => sound("tap"));
    market.value = filter;
    market.onchange = () => {
      for (const b of panel.querySelectorAll("[data-buy]")) {
        const key = b.dataset.buy;
        const category =
          trees[key] || ["manzano", "naranjo"].includes(key)
            ? "frutas"
            : flowers[key] || key === "girasol"
              ? "flores"
              : key === "azada"
                ? "equipo"
                : "adornos";
        b.hidden =
          market.value === "disponibles"
            ? b.disabled
            : market.value !== "todo" && market.value !== category;
      }
      panel.querySelector(".empty-market").hidden = !!panel.querySelector("[data-buy]:not([hidden])");
    };
    market.onchange();
    for (const b of panel.querySelectorAll("[data-go]")) {
      b.setAttribute("aria-haspopup", "dialog");
      b.onclick = () => {
        sound("tap");
        const metric = { ".delivery": "pedidos", ".seed-book": "album", ".garden-market": "tienda" }[
          b.dataset.go
        ];
        if (metric) sectionMetric(metric);
        if (b.dataset.go === ".garden-market") showShop("goods");
        displayMenu(b.dataset.go);
      };
    }
    panel.querySelector("[data-cover]").onclick = () =>
      apply(
        (map) => {
          if (map.cubierta || balance(map) < price) return;
          map.cubierta = true;
          return map;
        },
        -1,
        "cover",
      );
    const advance = panel.querySelector("[data-day]");
    cuentaAtras(advance, cells, "avanceEn", "Avanzar");
    advance.onclick = () => {
      if (espera(cells, "avanceEn")) return;
      if (danger && risk && !confirm("Se perderán " + risk + " brotes húmedos. ¿Avanzar de todos modos?"))
        return;
      apply(
        (map) => {
          if ((map.dia || 0) !== day || espera(map, "avanceEn")) return;
          if (map.bomba || tomorrow === 1 || tomorrow === 2) {
            for (let i = 0; i < space; i++) {
              const crop = map[i];
              if (!water[crop]) continue;
              if (tomorrow === 2 && !map.cubierta && wet(crop)) {
                if (!danger || cells[i] !== crop) return;
                map[i] = "barro";
              } else map[i] = water[crop];
            }
          }
          map.dia = day + 1;
          map.avanceEn = serverTimestamp();
          return map;
        },
        -1,
        ["sun", "rain", "storm", "sun"][tomorrow],
      );
    };
    panel.querySelector("[data-deliver]").onclick = () =>
      apply(
        (map) => {
          if ((map.pedidos || 0) !== delivered) return;
          const found = Object.keys(map)
            .filter((k) => map[k] === product && !reserved.has(+k))
            .slice(0, needed);
          if (found.length < needed) return;
          found.forEach((k) => (map[k] = "surco"));
          map.cesta = (map.cesta || 0) + needed;
          map.pedidos = delivered + 1;
          return map;
        },
        -1,
        "harvest",
        "Pedido entregado · +6 fichas",
      );
    const rain = panel.querySelector("[data-rain]");
    if (rain) cuentaAtras(rain, cells, "riegoEn", "Regar todo");
    if (rain)
      rain.onclick = () => {
        if (!Object.values(cells).some((c) => water[c])) {
          status.textContent = "Siembra primero para aprovechar la lluvia.";
          return;
        }
        apply(
          (map) => {
            if (espera(map, "riegoEn") || !Object.values(map).some((c) => water[c])) return;
            for (const key of Object.keys(map)) if (water[map[key]]) map[key] = water[map[key]];
            map.riegoEn = serverTimestamp();
            return map;
          },
          -1,
          "rain",
        );
      };
    panel.querySelectorAll("[data-buy]").forEach(
      (b) =>
        (b.onclick = () => {
          sound("vender");
          closeMenu();
          return buy(b.dataset.buy);
        }),
    );
    panel.querySelectorAll("[data-cell]").forEach(
      (b) =>
        (b.onclick = async () => {
          const i = b.dataset.cell,
            old = cells[i] || null;
          if (old === "fuente" && tool !== "quitar") {
            if (rain?.disabled) status.textContent = "La fuente se está recargando. Puedes regar a mano.";
            else rain?.click();
            return;
          }
          let next;
          const action =
            tool === "auto"
              ? !old || old === "barro"
                ? "surco"
                : old === "surco"
                  ? chosen
                  : water[old]
                    ? "agua"
                    : ready.includes(old)
                      ? "cosecha"
                      : ""
              : tool;
          if (old === "barro" && action !== "surco") {
            sound("quitar");
            status.textContent = "Usa la azada para drenar esta parcela.";
            return;
          }
          if (reserved.has(+i) && action === "cosecha") {
            status.textContent =
              "Reservada para " + tracked.name + ". Abre el taller o deja de seguir la receta.";
            return;
          }
          if (action === "cosecha" && ready.includes(old)) next = "surco";
          else if (action === "quitar" && old) next = null;
          else if (action === "surco" && (!old || old === "barro")) next = "surco";
          else if (action === "agua") next = water[old];
          else if (old === "surco" && (seeds.includes(action) || owns.includes(action))) next = action;
          if (next === undefined) {
            status.textContent = !old
              ? "Prepara esta parcela con la azada."
              : old === "surco"
                ? "La tierra está lista. Elige una semilla o una planta."
                : ready.includes(old)
                  ? "¡Ya maduró! Selecciona Cosechar."
                  : old === "fuente" || decor[old]
                    ? "Usa Retirar si quieres mover el adorno."
                    : ready.includes(water[old])
                      ? "Riega una vez más para que florezca."
                      : "Elige Agua para regar el brote.";
            return;
          }
          const harvest = action === "cosecha";
          await apply(
            (map) => {
              if ((map[i] || null) !== old) return undefined;
              if (next === null) delete map[i];
              else map[i] = old === "surco" ? sow(map, next) : next;
              if (harvest) map.cesta = (map.cesta || 0) + 1;
              return map;
            },
            Number(i),
            harvest ? "picked" : action === "agua" ? "rain" : action === "surco" ? "plant" : "tap",
          );
        }),
    );
  }
  draw();
}
