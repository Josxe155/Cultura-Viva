// El tablero se genera a partir del número de ruta. Cada flor pertenece a un camino posible.
export const routes = [
  ["El primer vuelo", 0, 0, 4, 6],
  ["El arroyo", 3, 0, 4, 9],
  ["El huerto en flor", 8, 1, 5, 12],
  ["Los altos del molino", 16, 2, 5, 15],
  ["Las terrazas", 30, 3, 6, 18],
  ["El santuario de las abejas", 50, 5, 6, 23],
];
export function unlocked(map, index) {
  const route = routes[index];
  return !!route && (map.cesta || 0) >= route[1] && (map.pedidos || 0) >= route[2];
}
export const adjacent = (a, b, n) =>
  Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n)) === 1;

export function puzzle(index) {
  const [, , , n, moves] = routes[index];
  let seed = 9271 + 51 * index;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const cells = Array.from({ length: n * n }, (_, i) => i);
  const path = [n * (n - 1)];
  function extend() {
    if (path.length === moves + 1) return true;
    const options = cells.filter((i) => !path.includes(i) && adjacent(path.at(-1), i, n));
    while (options.length) {
      path.push(options.splice(Math.floor(random() * options.length), 1)[0]);
      if (extend()) return true;
      path.pop();
    }
    return false;
  }
  if (!extend()) throw Error("Ruta incompleta");
  const flowers = path.filter((_, i) => i > 0 && i < moves && (i % 3 === 2 || i === moves - 1));
  const rocks = cells.filter((i) => !path.includes(i) && random() < 0.48);
  return { n, moves, cells, path, flowers, rocks };
}

export function visit(board, trail, i) {
  const { n, moves, path, flowers, rocks } = board;
  if (!adjacent(trail.at(-1), i, n) || rocks.includes(i) || trail.includes(i))
    return "Elige una casilla vecina libre, sin diagonales.";
  if (i === path.at(-1) && !flowers.every((f) => trail.includes(f)))
    return "Visita todas las flores antes de entrar en la colmena.";
  if (trail.length > moves) return "Te quedaste sin vuelos. Deshaz un paso o vuelve a empezar.";
  trail.push(i);
  return "";
}

export function finish(map, index) {
  if ((map.rutas || 0) !== index || !unlocked(map, index)) return;
  map.rutas = index + 1;
  return map;
}

const drawings = {
  Abeja: `<g stroke="#522e27" stroke-width="3.5" stroke-linecap="round">
    <path d="M23 25 17 12m25 13 6-13" fill="none"/>
    <g fill="#e0fbff" stroke="#427480"><ellipse cx="14" cy="32" rx="10" ry="14" transform="rotate(-34 14 32)"/><ellipse cx="50" cy="32" rx="10" ry="14" transform="rotate(34 50 32)"/></g>
    <rect x="15" y="17" width="34" height="39" rx="17" fill="#ffcc38"/>
    <path stroke-width="6" d="M18 43h28"/><path d="M24 30v2m16-2v2m-11 3q3 3 6 0" fill="none"/>
    <circle cx="17" cy="11" r="2"/><circle cx="48" cy="11" r="2"/>
  </g>`,
  Roca: '<path d="M5 44 14 22 36 11 52 23 60 46 41 55H17Z" fill="#597080" stroke="#405764" stroke-width="3"/><path d="M14 22 36 11 50 23 28 31 6 44Z" fill="#c2d6d2"/><path d="M28 31 50 23 43 44 31 54Z" fill="#899da5"/><path d="M17 23 36 14" stroke="#fff" stroke-width="3"/>',
  Colmena:
    '<path d="M8 53H56M13 44H51M16 34H48M21 24H43M27 14H37" stroke="#9b471e" stroke-width="13" stroke-linecap="round"/><path d="M10 50H54M14 41H50M17 31H47M22 21H42M27 12H37" stroke="#ffb51e" stroke-width="9" stroke-linecap="round"/><path d="M24 53V41a8 8 0 0 1 16 0v12" fill="#602d1c"/><path d="M20 29h6m0-10h6" stroke="#fff599" stroke-width="4" stroke-linecap="round"/>',
  Flor:
    Array.from(
      { length: 6 },
      (_, i) =>
        `<ellipse cx="32" cy="17" rx="10" ry="13" fill="#ff85ac" stroke="#c73767" stroke-width="2.5" transform="rotate(${60 * i} 32 32)"/>`,
    ).join("") +
    '<circle cx="32" cy="32" r="11" fill="#ffcf36" stroke="#ac5022" stroke-width="3"/><circle cx="29" cy="29" r="4" fill="#fff7b4"/>',
};
export const emblem = (name) =>
  `<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="53" rx="22" ry="5" fill="#303d2340"/>${drawings[name]}</svg>`;

export function mountFlight(root, index, earned, sound, complete, practice = false) {
  const board = puzzle(index);
  const { n, moves, cells, path, flowers, rocks } = board;
  const trail = [path[0]];
  root.innerHTML = `<div class="honey-grid" style="--side:${n}"></div>
    <div class="flight-info"><p class="eyebrow">RUTA ${index + 1} DE ${routes.length}</p>
    <h3>${routes[index][0]}</h3>
    <p>Guía la abeja por todas las flores y termina en la colmena. Avanza a una casilla vecina sin repetir el camino. También puedes usar las flechas.</p>
    <strong class="fuel"></strong><p aria-live="polite"></p>
    <div class="flight-buttons"><button data-undo>Deshacer</button><button data-reset>Reiniciar</button><button data-hint>Pista</button></div></div>`;
  const boardEl = root.querySelector(".honey-grid");
  const note = root.querySelector("[aria-live]");
  const buttons = cells.map((i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.onclick = () => step(i);
    boardEl.append(b);
    return b;
  });
  let won = false;
  function paint(text = "") {
    const pos = trail.at(-1);
    const count = flowers.filter((i) => trail.includes(i)).length;
    root.querySelector(".fuel").textContent =
      `🌸 ${count}/${flowers.length} · ${moves + 1 - trail.length} vuelos disponibles`;
    note.textContent = text;
    root.querySelector("[data-undo]").disabled = trail.length === 1;
    for (const [i, b] of buttons.entries()) {
      const visited = trail.includes(i),
        rock = rocks.includes(i);
      const label =
        i === pos
          ? "Abeja"
          : rock
            ? "Roca"
            : visited
              ? "Recorrida"
              : i === path.at(-1)
                ? "Colmena"
                : flowers.includes(i)
                  ? "Flor"
                  : "Libre";
      if (b.dataset.kind !== label) {
        b.dataset.kind = label;
        if (drawings[label]) b.innerHTML = emblem(label);
        else b.textContent = visited ? "•" : "";
      }
      b.setAttribute("aria-label", `${label}, fila ${1 + Math.floor(i / n)}, columna ${1 + (i % n)}`);
      b.className = visited ? "trail" : !rock && adjacent(pos, i, n) ? "neighbor" : "";
      b.tabIndex = i === pos ? 0 : -1;
    }
  }
  function step(i) {
    if (won || trail.at(-1) === path.at(-1)) return;
    const message = visit(board, trail, i);
    if (message) {
      note.textContent = message;
      return;
    }
    sound(flowers.includes(i) ? "plant" : "tap");
    paint(
      trail.length > moves && i !== path.at(-1) ? "Sin vuelos. Deshaz un paso o reinicia la ruta." : "",
    );
    buttons[i].focus({ preventScroll: true });
    if (i === path.at(-1)) {
      sound("harvest");
      if (earned) {
        note.textContent = practice
          ? "¡Práctica completada! Llegaste a la colmena."
          : "¡Vuelo perfecto! Ya recibiste el premio de esta ruta.";
        return;
      }
      won = true;
      note.textContent = "¡Colmena alcanzada!";
      complete();
    }
  }
  boardEl.onkeydown = (e) => {
    const delta = { ArrowLeft: -1, ArrowUp: -n, ArrowRight: 1, ArrowDown: n }[e.key];
    if (!delta) return;
    e.preventDefault();
    const next = trail.at(-1) + delta;
    if (buttons[next]) step(next);
  };
  root.querySelector("[data-undo]").onclick = () => {
    trail.pop();
    paint();
    buttons[trail.at(-1)].focus({ preventScroll: true });
  };
  root.querySelector("[data-reset]").onclick = () => {
    trail.length = 1;
    paint();
    buttons[trail[0]].focus({ preventScroll: true });
  };
  root.querySelector("[data-hint]").onclick = () => {
    const same = trail.every((v, i) => v === path[i]);
    if (trail.at(-1) === path.at(-1)) return;
    paint(same ? "Sigue la casilla dorada." : "Deshaz pasos hasta volver a la ruta sugerida.");
    const next = path[trail.length];
    if (same && next !== undefined) buttons[next].classList.add("hint");
  };
  paint();
}
