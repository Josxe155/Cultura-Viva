import {
  auth,
  authErrorMessage,
  isAdmin,
  redirectResult,
  signInWithGoogle,
} from "/js/firebase-client.js?v=roles3";
import {
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

export function watchSession(reset, ready) {
  const header = document.querySelector("body > header"),
    menu = header.querySelector("#siteNav"),
    toggle = header.querySelector("#hamb");
  const links = document.createElement("div");
  links.className = "quick-links";
  links.innerHTML =
    '<a href="/">Inicio</a><a href="/recursos">Recursos</a><a href="/compromiso">Mi compromiso</a>';
  const account = document.createElement("div");
  account.className = "nav-auth";
  header.querySelector(".header-actions")?.remove();
  header.append(links, toggle, account);
  toggle.setAttribute("aria-controls", "siteNav");
  toggle.insertAdjacentHTML(
    "beforeend",
    document.querySelector("#adminPanel")
      ? "<span>Menú</span>"
      : "<span>Temas</span>",
  );
  for (const [href, label] of [
    ["/compromiso", "Mi compromiso"],
    ["/contacto", "Contacto"],
  ]) {
    if (!menu.querySelector(`a[href^="${href}"]`)) {
      const a = document.createElement("a");
      a.href = href;
      a.textContent = label;
      menu.append(a);
    }
  }
  for (const a of header.querySelectorAll("a:not(.brand)")) {
    if (
      a.pathname.replace(/\.html$/, "") ===
      location.pathname.replace(/\.html$/, "")
    )
      a.setAttribute("aria-current", "page");
  }
  const button = document.createElement("button");
  button.type = "button";
  button.className = "nav-login";
  const label = document.createElement("span");
  button.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/></svg>';
  button.append(label);
  account.append(button);
  const alert = document.createElement("div");
  alert.className = "session-alert";
  alert.setAttribute("role", "alert");
  alert.hidden = true;
  header.after(alert);
  let timer,
    revision = 0,
    current = null;
  function report(message) {
    clearTimeout(timer);
    alert.hidden = false;
    alert.textContent = message;
    timer = setTimeout(() => (alert.hidden = true), 8000);
  }
  function render(user, pending = false) {
    current = user;
    label.textContent = user ? "Cerrar sesión" : "Iniciar sesión";
    button.disabled = pending;
    button.title = user
      ? "Sesión de " + (user.displayName || user.email)
      : "Continuar con Google";
    button.setAttribute(
      "aria-label",
      user
        ? label.textContent + " de " + (user.displayName || user.email)
        : label.textContent,
    );
  }
  render(null, true);
  redirectResult.catch((error) => report(authErrorMessage(error)));
  button.onclick = async () => {
    button.disabled = true;
    try {
      if (current) await signOut(auth);
      else await signInWithGoogle();
    } catch (error) {
      report(
        current
          ? "No se pudo cerrar la sesión. Vuelve a intentarlo."
          : authErrorMessage(error),
      );
    } finally {
      button.disabled = false;
    }
  };
  onAuthStateChanged(auth, async (candidate) => {
    const version = ++revision;
    const active = () =>
      revision === version && auth.currentUser?.uid === candidate?.uid;
    reset();
    menu.querySelectorAll("[data-admin-link]").forEach((el) => el.remove());
    render(null, true);
    let user = null;
    if (
      candidate?.uid &&
      !candidate.isAnonymous &&
      candidate.providerData?.some((p) => p.providerId === "google.com")
    ) {
      try {
        await candidate.getIdToken();
        if (active()) user = candidate;
      } catch {
        if (active())
          report("No se pudo validar la sesión. Vuelve a iniciar sesión.");
      }
    }
    if (!active()) return;
    render(user);
    const admin = user
      ? await isAdmin(user).catch(() => {
          if (!active()) return false;
          report("No se pudieron verificar los permisos de edición.");
          return false;
        })
      : false;
    if (!active()) return;
    if (admin && !document.querySelector("#adminPanel")) {
      const a = document.createElement("a");
      a.href = "/admin";
      a.textContent = "Administrar";
      a.dataset.adminLink = "";
      menu.prepend(a);
    }
    await ready(user, admin, active);
  });
}
