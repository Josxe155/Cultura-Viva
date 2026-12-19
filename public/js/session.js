import { guestEntry, profileSession } from "/js/profile.js?v=entrada1";
import {
  auth,
  authErrorMessage,
  isAdmin,
  redirectResult,
  signInWithGoogle,
} from "/js/firebase-client.js?v=entrada1";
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
    '<a href="/">Inicio</a><a href="/aula">Aula</a><a href="/recursos">Recursos</a>';
  const account = document.createElement("div");
  account.className = "nav-auth";
  header.querySelector(".header-actions")?.remove();
  header.append(links, toggle, account);
  toggle.setAttribute("aria-controls", "siteNav");
  toggle.innerHTML =
    '<span class="cv-lines" aria-hidden="true"><i></i><i></i><i></i></span><span class="cv-menu-name">Menú</span>';
  const profileButton = document.createElement("button");
  profileButton.type = "button";
  profileButton.className = "cv-profile-link";
  profileButton.setAttribute("aria-haspopup", "dialog");
  const actions = document.createElement("div");
  actions.className = "cv-menu-actions";
  const shortcut = document.createElement("button");
  shortcut.type = "button";
  shortcut.className = "cv-avatar-link";
  shortcut.setAttribute("aria-label", "Abrir mi perfil");
  shortcut.setAttribute("aria-haspopup", "dialog");
  let profile, entry;
  profileButton.onclick = shortcut.onclick = () => {
    if (menu.classList.contains("open")) toggle.click();
    profile?.open();
  };
  for (const [href, label] of [
    ["/aula", "Aula de práctica"],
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
    actions.remove();
    shortcut.remove();
    account.append(button);
    if (user && profile) {
      profileButton.replaceChildren(
        profile.avatar(),
        document.createTextNode("Perfil"),
      );
      shortcut.replaceChildren(
        profile.avatar(),
        document.createTextNode("Perfil"),
      );
      actions.replaceChildren(profileButton, button);
      menu.prepend(actions);
      account.append(shortcut);
    }
    label.textContent = user ? "Cerrar sesión" : "Iniciar sesión";
    button.disabled = pending;
    button.hidden = pending;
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
    entry?.destroy();
    entry = null;
    profile?.destroy();
    profile = null;
    if (menu.classList.contains("open")) toggle.click();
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
    if (user) {
      profile = profileSession(user, active, async (message) => {
        try {
          await signOut(auth);
        } catch {
          message.textContent =
            "No se pudo cerrar la sesión. Inténtalo otra vez.";
        }
      });
      if (!(await profile.completed) || !active()) return;
    } else {
      entry = guestEntry();
      if (entry) await entry.completed;
      if (!active()) return;
    }
    render(user);
    const admin = user
      ? await isAdmin(user).catch(() => {
          if (!active()) return false;
          report("No se pudieron verificar los permisos de edición.");
          return false;
        })
      : false;
    if (!active()) return;
    profile?.setAdmin(admin);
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
