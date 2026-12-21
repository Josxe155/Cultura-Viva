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
  ])
    document.documentElement.classList.toggle(
      key,
      localStorage.getItem("cv-" + key) === "1",
    );
} catch {}
