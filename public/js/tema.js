try {
  document.documentElement.classList.toggle(
    "noche",
    localStorage.getItem("cv-noche") === "1",
  );
} catch {}
