try {
  document.documentElement.classList.toggle(
    "noche",
    localStorage.getItem("cv-noche") === "1",
  );
} catch {}

try {
  for (const key of [
    "sin-vivi",
    "sin-jardin",
    "menos-movimiento",
    "letra-grande",
    "letra-media",
    "tema-auto",
    "enlaces-visibles",
    "lectura-amplia",
    "titulos-simples",
    "lectura-estrecha",
    "barra-lectura",
    "subir-inicio",
    "temas-compactos",
    "foco-alto",
  ])
    document.documentElement.classList.toggle(
      key,
      localStorage.getItem("cv-" + key) === "1",
    );
} catch {}

try {
  const html = document.documentElement;
  if (html.classList.contains("tema-auto"))
    html.classList.toggle(
      "noche",
      matchMedia("(prefers-color-scheme: dark)").matches,
    );
  const volume = Number(localStorage.getItem("cv-volumen") ?? "100");
  if (Number.isFinite(volume) && volume >= 0 && volume <= 100)
    html.dataset.volumen = String(volume);
} catch {}
