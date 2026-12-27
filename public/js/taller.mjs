// Todos los ingredientes se recogen de las parcelas maduras en la misma transacción.
export const recipes = [
  {
    id: "ramo",
    name: "Ramo silvestre",
    ingredients: { flor: 3 },
    bonus: 2,
    colors: ["#ee749f", "#ffe18a"],
  },
  {
    id: "dulce",
    name: "Mermelada de fresa",
    ingredients: { fresa: 3 },
    bonus: 4,
    colors: ["#c93956", "#ff899c"],
  },
  {
    id: "crema",
    name: "Crema de calabaza",
    ingredients: { calabaza: 2, zanahoria: 1 },
    bonus: 6,
    colors: ["#ef8332", "#ffc44f"],
  },
  {
    id: "esencia",
    name: "Esencia floral",
    ingredients: { lavanda: 2, flor: 2 },
    bonus: 7,
    colors: ["#8562c1", "#e4bfff"],
  },
  {
    id: "jugo",
    name: "Mosto de uva",
    ingredients: { uva: 3, lavanda: 1 },
    bonus: 9,
    colors: ["#643686", "#c897ff"],
  },
  {
    id: "fresco",
    name: "Refresco de verano",
    ingredients: { sandia: 2, fresa: 2, uva: 1 },
    bonus: 12,
    colors: ["#dc4569", "#ff9e73"],
  },
];

export function harvestPlan(map, recipe) {
  const selected = [];
  const needs = Object.entries(recipe.ingredients).map(([key, amount]) => {
    const plots = Array.from({ length: 12 + 4 * (map.ampliacion || 0) }, (_, i) => i)
      .filter((i) => map[i] === key)
      .slice(0, amount);
    selected.push(...plots);
    return { key, amount, missing: amount - plots.length };
  });
  const count = needs.reduce((n, v) => n + v.amount, 0);
  return { selected, needs, complete: selected.length === count, value: count * 2 + recipe.bonus };
}

export function craft(map, recipe) {
  const { selected, complete } = harvestPlan(map, recipe);
  if (!complete) return;
  for (const id of selected) map[id] = "surco";
  map.cesta = (map.cesta || 0) + selected.length;
  map.vendidas = (map.vendidas || 0) + selected.length;
  map.taller = { ...map.taller, [recipe.id]: (map.taller?.[recipe.id] || 0) + 1 };
  return map;
}
export const earnings = (map) => recipes.reduce((sum, r) => sum + (map.taller?.[r.id] || 0) * r.bonus, 0);

export function productArt(recipe) {
  const [body, shine] = recipe.colors;
  const shape =
    recipe.id === "ramo"
      ? `<path d="M21 36 68 36 48 79H39Z" fill="#d1975b" stroke="#945535" stroke-width="3"/><path d="M28 50L56 65" stroke="#ffefb7" stroke-width="5"/>
    ${[
      [43, 18],
      [25, 30],
      [60, 32],
      [42, 39],
    ]
      .map(
        ([x, y], i) =>
          `<g transform="translate(${x} ${y})"><path stroke="${i % 2 ? shine : body}" stroke-width="17" stroke-linecap="round" d="M-8 0H8M0-8V8"/><circle r="6" fill="#bc642f"/></g>`,
      )
      .join("")}`
      : `<rect x="17" y="17" width="54" height="58" rx="14" fill="#fff8df" stroke="#703d2e" stroke-width="3"/>
     <rect x="20" y="26" width="48" height="46" rx="10" fill="${body}"/>
     <path d="M26 36V55" stroke="${shine}" stroke-width="6" stroke-linecap="round"/>
     <rect x="15" y="9" width="58" height="14" rx="5" fill="${shine}" stroke="#703d2e" stroke-width="3"/>
     <circle cx="45" cy="49" r="15" fill="#fff4cd"/><path d="M38 55Q30 41 54 39Q55 58 38 55" fill="#489557"/><path d="M36 58L48 46" stroke="#21543d" stroke-width="3"/>`;
  return `<svg viewBox="0 0 88 88" aria-hidden="true"><ellipse cx="44" cy="76" rx="33" ry="7" fill="#49281225"/>${shape}</svg>`;
}
