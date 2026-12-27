// El motor de Phaser CE incorpora su versión de PixiJS. Solo se carga al entrar en la isla.
const assets = "/assets/isla/";
const scripts = new Map();
function load(name) {
  if (!scripts.has(name))
    scripts.set(
      name,
      new Promise((resolve, reject) => {
        const el = document.createElement("script");
        el.src = "/vendor/jardin/" + name + ".min.js";
        el.onload = resolve;
        el.onerror = () => {
          scripts.delete(name);
          reject(new Error(name));
        };
        document.head.append(el);
      }),
    );
  return scripts.get(name);
}
const pieces = [
  ["Pradera", 0],
  ["Pinos", 0],
  ["Bosque", 0],
  ["Rocas", 0],
  ["Trigo", 0],
  ["Casa", 0],
  ["Granero", 5],
  ["Molino", 12],
  ["Refugio", 24],
  ["Castillo", 36],
];
function mapFromTiled(xml) {
  const map = new DOMParser().parseFromString(xml, "application/xml").documentElement;
  const attr = (k) => Number(map.getAttribute(k));
  const w = attr("tilewidth"),
    h = attr("tileheight"),
    step = (h + attr("hexsidelength")) / 2;
  const data = map.querySelector("layer data").textContent.trim().split(",").map(Number);
  return data.flatMap((id, i) => {
    const y = Math.floor(i / attr("width")),
      x = i % attr("width");
    return id ? [{ kind: id - 1, x: 360 + (x - 2 + (y % 2) / 2) * w, y: 300 + (y - 2) * step }] : [];
  });
}
const goals = [
  [2, 2, "Junta tres bosques"],
  [5, 4, "Casa junto a dos campos de trigo"],
  [3, 1, "Rocas junto a dos zonas de pinos"],
];

// Cada reto exige dos vecinos del mismo hexágono central.
function combinations(points) {
  return points.flatMap((p, i) => {
    const near = points
      .map((q, j) => j)
      .filter((j) => j !== i && Math.hypot(points[j].x - p.x, points[j].y - p.y) < 130);
    return near.flatMap((j, k) => near.slice(k + 1).map((l) => [i, j, l]));
  });
}
export async function build(host, cells, signal, save) {
  const response = await fetch(assets + "isla.tmx", { signal });
  if (!response.ok) throw Error("Mapa no disponible");
  const points = mapFromTiled(await response.text());
  if (points.length !== 19) throw Error("Mapa incompleto");
  if (signal.aborted || !host.isConnected) return;
  const paths = combinations(points);
  const total = cells.cesta || 0;
  const layout = cells.isla ? Array.from(cells.isla, Number) : points.map((p) => p.kind);
  let tool = 2;
  const undo = [];
  const root = document.documentElement;
  const reduce =
    matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("menos-movimiento");
  let clips;
  load("howler.core")
    .then(() => {
      if (!signal.aborted)
        clips = ["tierra", "gota"].map((name) => new window.Howl({ src: [assets + name + ".mp3"] }));
    })
    .catch(() => {}); // Sin sonido se puede seguir jugando.
  function play(idx) {
    if (!clips || document.hidden || root.classList.contains("sin-jardin")) return;
    clips[idx].volume((Number(root.dataset.volumen ?? 100) / 100) * 0.6);
    clips[idx].play();
  }
  const original = layout.join("");
  host.innerHTML = `
    <div class="island-info"><strong>${cells.premioIsla ? "✓ Premio recibido · 6 fichas" : "Gana 6 fichas para el jardín"}</strong><span data-stars></span></div>
    <p class="island-intro">Completa los tres retos a la vez y guarda la isla. El premio se entrega una sola vez. Construir es gratis.</p>
    <div class="island-goals">${goals.map(([, , name], i) => `<button data-clue="${i}">${name}</button>`).join("")}</div>
    <p class="island-hint" role="status"></p>
    <div class="island-body"><div class="sea"><div class="ocean"></div><div class="land"></div></div>
    <div class="pieces">${pieces.map(([name, min], id) => `<button data-piece="${id}" ${total < min ? "disabled" : ""}><i style="background-position:${(id % 5) * 25}% ${id >= 5 ? 100 : 0}%"></i>${name}${min > total ? `<small>${min} cosechas</small>` : ""}</button>`).join("")}</div></div>
    <div class="island-bar"><button data-revert>Deshacer</button><button data-help>Pista</button><button data-keep>Guardar isla</button></div>`;
  const find = (s) => host.querySelector(s);
  const land = find(".land"),
    ocean = find(".ocean"),
    hint = find(".island-hint");

  const matches = (board, g) =>
    paths.some(
      ([i, j, k]) => board[i] === goals[g][0] && board[j] === goals[g][1] && board[k] === goals[g][1],
    );
  let achieved,
    marked = -1;
  function refresh(message = "") {
    achieved = goals.map((_, g) => matches(layout, g));
    const complete = achieved.every(Boolean);
    find("[data-stars]").textContent = achieved.map((b) => (b ? "★" : "☆")).join(" ");
    land.parentElement.classList.toggle("complete", complete);
    for (const b of host.querySelectorAll("[data-clue]")) {
      const g = Number(b.dataset.clue);
      b.classList.toggle("solved", achieved[g]);
      b.textContent = (achieved[g] ? "✓ " : "") + goals[g][2];
    }
    host.toggleAttribute("data-dirty", layout.join("") !== original);
    find("[data-revert]").disabled = !undo.length;
    find("[data-help]").disabled = complete;
    find("[data-keep]").textContent =
      complete && !cells.premioIsla ? "Guardar y ganar 6 fichas" : "Guardar isla";
    hint.textContent =
      message ||
      (complete
        ? "¡Tres estrellas! Guarda para conservar tu diseño."
        : "Pieza activa · " + pieces[tool][0] + ". Toca una zona o pide una pista.");
    for (const b of host.querySelectorAll("[data-piece]"))
      b.setAttribute("aria-pressed", Number(b.dataset.piece) === tool);
    for (const [i, b] of [...land.children].entries()) {
      const id = layout[i];
      b.firstChild.style.backgroundPosition = (id % 5) * 25 + "% " + (id >= 5 ? 100 : 0) + "%";
      b.classList.toggle("suggested", marked === i);
      b.setAttribute("aria-label", `Zona ${i + 1}, ${pieces[id][0]}. Colocar ${pieces[tool][0]}`);
    }
  }
  function clue(g) {
    if (achieved[g]) return refresh("✓ " + goals[g][2] + ". Este reto ya está completo.");
    // Preferir la combinación más próxima que conserve los demás retos.
    let best,
      score = Infinity;
    for (const path of paths) {
      const changes = path.map((i, k) => [i, goals[g][k ? 1 : 0]]).filter(([i, v]) => layout[i] !== v);
      const trial = layout.slice();
      let weight = changes.length;
      for (const [i, v] of changes) {
        trial[i] = v;
        if (achieved.some((ok, n) => ok && !matches(trial, n))) weight += 10;
      }
      if (weight < score) {
        best = changes[0];
        score = weight;
      }
    }
    [marked, tool] = best;
    refresh("Toca la zona marcada para colocar " + pieces[tool][0] + ".");
    land.children[marked].focus({ preventScroll: true });
  }
  function change(i, next) {
    marked = -1;
    layout[i] = next;
    if (!reduce)
      land.children[i].firstChild.animate?.([{ transform: "scale(.8)" }, { transform: "scale(1)" }], {
        duration: 200,
      });
    refresh();
    play(0);
  }
  for (const [i, { x, y }] of points.entries()) {
    const b = document.createElement("button");
    b.style.left = (x / 720) * 100 + "%";
    b.style.top = (y / 600) * 100 + "%";
    b.append(document.createElement("i"));
    b.onclick = () => {
      if (tool === layout[i])
        return refresh("Aquí ya hay " + pieces[tool][0] + ". Elige otra zona o pieza.");
      undo.push([i, layout[i]]);
      change(i, tool);
    };
    land.append(b);
  }
  for (const b of host.querySelectorAll("[data-piece]"))
    b.onclick = () => {
      marked = -1;
      tool = Number(b.dataset.piece);
      refresh("Pieza activa · " + pieces[tool][0] + ". Toca una zona del mapa.");
      play(1);
    };
  for (const b of host.querySelectorAll("[data-clue]")) b.onclick = () => clue(Number(b.dataset.clue));
  find("[data-help]").onclick = () => clue(achieved.indexOf(false));
  find("[data-revert]").onclick = () => change(...undo.pop());
  find("[data-keep]").onclick = () => save(layout.join(""), achieved.every(Boolean));
  refresh("Elige una pieza y toca el mapa. Pulsa un reto para recibir una pista.");
  signal.addEventListener(
    "abort",
    () => {
      for (const clip of clips || []) clip.unload();
      host.replaceChildren();
    },
    { once: true },
  );
  // El tablero ya es interactivo, incluso si falla la carga de la animación del mar.
  if (!reduce)
    animateSea(ocean, points, signal).catch(() => {
      ocean.replaceChildren();
    });
}

async function animateSea(ocean, points, signal) {
  window.PhaserGlobal = { ...window.PhaserGlobal, disableAudio: true, hideBanner: true, stopFocus: true };
  await load("phaser-pixi");
  if (signal.aborted || !ocean.isConnected) return;
  const { Phaser, PIXI } = window;
  const waves = [];
  const game = new Phaser.Game({
    width: 720,
    height: 600,
    renderer: Phaser.CANVAS,
    parent: ocean,
    transparent: true,
    enableDebug: false,
    state: {
      create() {
        if (signal.aborted) return;
        this.input.enabled = false;
        this.stage.disableVisibilityChange = false;
        this.time.desiredFps = 30;
        // Una textura compartida de PixiJS para las ondas alrededor de la costa.
        const ripple = this.add.bitmapData(42, 10);
        ripple.ctx.strokeStyle = "#edffff";
        ripple.ctx.lineWidth = 3;
        ripple.ctx.beginPath();
        ripple.ctx.moveTo(0, 2);
        ripple.ctx.quadraticCurveTo(10, 10, 20, 3);
        ripple.ctx.quadraticCurveTo(30, 10, 40, 2);
        ripple.ctx.stroke();
        const texture = PIXI.Texture.fromCanvas(ripple.canvas);
        for (let i = 0; i < 36; i++) {
          const wave = this.add.image(0, 0, texture);
          wave.position.set((i * 163) % 700, (i * 89) % 590);
          wave.alpha = 0.42;
          waves.push(wave);
        }
        const coast = this.add.graphics(0, 0);
        for (const { x, y } of points) {
          coast.beginFill(0x136782);
          coast.drawPolygon([
            x,
            y - 58,
            x + 60,
            y - 22,
            x + 60,
            y + 48,
            x,
            y + 84,
            x - 60,
            y + 48,
            x - 60,
            y - 22,
          ]);
          coast.endFill();
          coast.beginFill(0xf6c171);
          coast.drawPolygon([
            x,
            y - 65,
            x + 60,
            y - 29,
            x + 60,
            y + 41,
            x,
            y + 77,
            x - 60,
            y + 41,
            x - 60,
            y - 29,
          ]);
          coast.endFill();
        }
      },
      update() {
        const t = this.time.now / 1000;
        waves.forEach((wave, i) => {
          wave.x = ((i * 163 + t * 9) % 780) - 45;
          wave.alpha = 0.32 + 0.22 * Math.sin(t * 2 + i);
        });
      },
    },
  });
  signal.addEventListener(
    "abort",
    () => {
      if (game.isBooted) game.destroy();
      else setTimeout(() => game.destroy(), 100);
    },
    { once: true },
  );
}
