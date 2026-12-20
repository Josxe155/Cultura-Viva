import { watchSession } from "/js/session.js?v=perfil-foto1";

const panel = document.querySelector("[data-panel-content]");
const heading = document.querySelector("[data-panel-heading]");
const denied = document.querySelector("[data-panel-denied]");
const navigation = document.querySelector("#siteNav");
const hamburger = document.querySelector("#hamb");

function setNavigationOpen(open) {
  navigation?.classList.toggle("open", open);
  hamburger?.setAttribute("aria-expanded", String(open));
  hamburger?.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
}

if (hamburger && navigation)
  hamburger.addEventListener("click", () =>
    setNavigationOpen(!navigation.classList.contains("open")),
  );
document.addEventListener("click", (event) => {
  if (
    !navigation?.classList.contains("open") ||
    navigation.contains(event.target) ||
    hamburger?.contains(event.target)
  )
    return;
  setNavigationOpen(false);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setNavigationOpen(false);
});
export function watchPrivatePanel(open, reset = () => {}) {
  watchSession(
    () => {
      heading.hidden = panel.hidden = denied.hidden = true;
      reset();
    },
    (user, admin, active) => {
      if (!admin) {
        if (user) denied.querySelector(".callout").textContent = "Esta cuenta no está autorizada. Usa una cuenta administradora de Google.";
        else denied.querySelector(".callout").textContent = "Inicia sesión con una cuenta administradora de Google.";
        denied.hidden = false;
        return;
      }
      heading.hidden = panel.hidden = false;
      return open(active);
    },
  );
}
