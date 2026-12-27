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
export async function build(host, cells, signal, save) {
  window.PhaserGlobal = { ...window.PhaserGlobal, disableAudio: true, hideBanner: true, stopFocus: true };
  const [xml] = await Promise.all([
    fetch(assets + "isla.tmx").then((r) => r.text()),
    load("phaser-pixi"),
    load("howler.core"),
  ]);
  if (signal.aborted || !host.isConnected) return;
  const points = mapFromTiled(xml);
  const total = cells.cesta || 0;
  const layout = cells.isla ? Array.from(cells.isla, Number) : points.map((p) => p.kind);
  let tool = 2;
  const undo = [];
  const root = document.documentElement;
  const reduce =
    matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("menos-movimiento");
  const clips = ["tierra", "gota"].map((name) => new window.Howl({ src: [assets + name + ".mp3"] }));
  function play(idx) {
    if (document.hidden || root.classList.contains("sin-jardin")) return;
    clips[idx].volume((Number(root.dataset.volumen ?? 100) / 100) * 0.6);
    clips[idx].play();
  }
  host.innerHTML = `
    <div class="island-info"><strong>Tu paisaje · ${total} cosechas</strong><span data-stars></span></div>
    <p class="island-intro">Elige una pieza y toca el mapa. Construir es gratis.</p>
    <div class="island-body"><div class="sea"><div class="ocean"></div><div class="land"></div></div>
    <div class="pieces">${pieces.map(([name, min], id) => `<button data-piece="${id}" ${total < min ? "disabled" : ""}><i style="background-position:${(id % 5) * 25}% ${id >= 5 ? 100 : 0}%"></i>${name}${min > total ? `<small>${min} cosechas</small>` : ""}</button>`).join("")}</div></div>
    <p class="island-hint" role="status"></p>
    <div class="island-bar"><button data-revert>Deshacer</button><button data-keep>Guardar isla</button></div>`;
  const find = (s) => host.querySelector(s);
  const land = find(".land"),
    ocean = find(".ocean"),
    hint = find(".island-hint");
  const tiles = [],
    waves = [];
  const goals = [
    "Junta tres bosques",
    "Rodea una casa con dos campos de trigo",
    "Pon rocas junto a dos pinos",
  ];
  function refresh() {
    const achieved = goals.map((_, goal) =>
      layout.some((type, i) => {
        if (type !== [2, 5, 3][goal]) return false;
        return (
          points.filter(
            (p, j) =>
              layout[j] === [2, 4, 1][goal] &&
              j !== i &&
              Math.hypot(p.x - points[i].x, p.y - points[i].y) < 130,
          ).length >= 2
        );
      }),
    );
    const left = achieved.indexOf(false);
    find("[data-stars]").textContent = achieved.map((b) => (b ? "★" : "☆")).join(" ");
    land.parentElement.classList.toggle("complete", left < 0);
    hint.textContent =
      left < 0 ? "¡Isla en equilibrio! Cumpliste los tres retos." : "Reto · " + goals[left] + ".";
    find("[data-revert]").disabled = !undo.length;
    for (const b of host.querySelectorAll("[data-piece]"))
      b.setAttribute("aria-pressed", Number(b.dataset.piece) === tool);
    for (const [i, b] of [...land.children].entries())
      b.setAttribute("aria-label", `Zona ${i + 1}, ${pieces[layout[i]][0]}. Colocar ${pieces[tool][0]}`);
  }
  const { Phaser, PIXI } = window;
  function change(i, next) {
    layout[i] = next;
    const tile = tiles[i];
    tile.frame = next;
    if (!reduce) {
      game.tweens.removeFrom(tile.scale);
      tile.scale.set(0.78);
      game.add.tween(tile.scale).to({ x: 1, y: 1 }, 320, Phaser.Easing.Back.Out, true);
    }
    refresh();
    play(0);
  }
  for (const b of host.querySelectorAll("[data-piece]"))
    b.onclick = () => {
      tool = Number(b.dataset.piece);
      refresh();
      play(1);
    };
  find("[data-revert]").onclick = () => change(...undo.pop());
  find("[data-keep]").onclick = () => save(layout.join(""));
  refresh();
  const game = new Phaser.Game({
    width: 720,
    height: 600,
    renderer: Phaser.CANVAS,
    parent: ocean,
    transparent: true,
    enableDebug: false,
    state: {
      preload() {
        this.load.spritesheet("hex", assets + "terreno.png", 120, 142);
        this.load.onFileError.add(() => {
          hint.textContent = "No se pudo cargar el mapa. Vuelve a abrir la isla.";
        });
      },
      create() {
        if (signal.aborted || !this.cache.checkImageKey("hex")) return;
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
        for (const [i, { x, y }] of points.entries()) {
          const sprite = this.add.sprite(x, y, "hex", layout[i]);
          sprite.anchor.set(0.5);
          tiles.push(sprite);
          const b = document.createElement("button");
          b.style.left = (x / 720) * 100 + "%";
          b.style.top = (y / 600) * 100 + "%";
          b.onclick = () => {
            if (tool === layout[i]) return;
            undo.push([i, layout[i]]);
            change(i, tool);
          };
          land.append(b);
        }
        refresh();
      },
      update() {
        if (reduce) return;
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
      for (const clip of clips) clip.unload();
      host.replaceChildren();
    },
    { once: true },
  );
}
