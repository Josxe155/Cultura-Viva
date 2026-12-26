import { paintBadge } from "./distintivos.js";
import { startMetrics, section } from "./medicion.js";
import { accountTheme, openSettings } from "./preferencias.js";
import { observar } from "./viva-db.js";
import { decorateNavigation } from "/js/icons.js?v=menu-editor1";
import {
  guestCourse,
  guestEntry,
  profileSession,
} from "/js/profile.js?v=cursos1";
import {
  auth,
  authErrorMessage,
  isAdmin,
  persistentSession,
  redirectResult,
  signInWithGoogle,
} from "/js/firebase-client.js?v=menu-editor1";
import {
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

export function watchSession(reset, ready) {
  startMetrics();
  const header = document.querySelector("body > header"),
    menu = header.querySelector("#siteNav"),
    toggle = header.querySelector("#hamb");
  const account = document.createElement("div");
  account.className = "nav-auth";
  header.querySelector(".header-actions")?.remove();
  header.append(account, toggle, menu);
  toggle.setAttribute("aria-controls", "siteNav");
  toggle.innerHTML =
    '<svg class="cv-lines" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 6h15"/><path d="M4.5 12h11"/><path d="M4.5 18h15"/></svg><span class="cv-menu-name">Menú</span>';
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
  let stopTheme;
  const config = document.createElement("button");
  config.type = "button";
  config.className = "cv-config";
  config.textContent = "Configuración";
  config.setAttribute("aria-haspopup","dialog");
  config.onclick = () => {
    if (menu.classList.contains("open")) toggle.click();
    section("configuracion");
    openSettings(current,toggle);
  };
  let profile, entry;
  const changeEntry = document.createElement("button");
  changeEntry.className = "cv-entry-change";
  changeEntry.textContent = "Elegir perfil y curso";
  changeEntry.onclick = async () => {
    if (menu.classList.contains("open")) toggle.click();
    const editor = guestEntry(true);
    entry = editor;
    await editor.completed;
    if (entry === editor && !auth.currentUser) location.reload();
  };
  profileButton.onclick = shortcut.onclick = () => {
    if (menu.classList.contains("open")) toggle.click();
    if (profile) section("perfil");
    profile?.open();
  };
  for (const [href, label] of [
    ["/aula", "Aula de práctica"],
    ["/aportes", "Aportes de docentes"],
    ["/compromiso", "Mi compromiso"],
    ["/contacto", "Contacto"],
    ["/buzon", "Buzón de sugerencias"],
  ]) {
    if (!menu.querySelector(`a[href^="${href}"]`)) {
      const a = document.createElement("a");
      a.href = href;
      a.textContent = label;
      menu.append(a);
    }
  }
  decorateNavigation(menu);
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
    changeEntry.remove();
    if (!pending && !user) menu.prepend(changeEntry);
    menu.prepend(config);
    shortcut.remove();
    account.append(button);
    if (user && profile) {
      profileButton.replaceChildren(
        profile.avatar(),
        document.createTextNode("Perfil"),
      );
      paintBadge(profileButton, profile.badge);
      shortcut.replaceChildren(
        profile.avatar(),
        document.createTextNode("Perfil"),
      );
      actions.replaceChildren(profileButton, config, button);
      menu.prepend(actions);
      account.append(shortcut);
    }
    label.textContent = user ? "Cerrar sesión" : "Iniciar sesión con Google";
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
  const watch = () =>
    onAuthStateChanged(auth, async (candidate) => {
      const version = ++revision;
      const active = () =>
        revision === version && auth.currentUser?.uid === candidate?.uid;
      stopTheme?.();
      document.querySelector(".preferencias")?.close();
      entry?.destroy();
      entry = null;
      profile?.destroy();
      profile = null;
      if (menu.classList.contains("open")) toggle.click();
      reset();
      menu.querySelectorAll("[data-admin-link]").forEach((el) => el.remove());
      render(null, true);
      const user =
        candidate?.uid &&
        !candidate.isAnonymous &&
        candidate.providerData?.some(
          (provider) => provider.providerId === "google.com",
        )
          ? candidate
          : null;
      const admin = user
        ? await isAdmin(user).catch(() => {
            if (!active()) return false;
            report("No se pudieron verificar los permisos de edición.");
            return false;
          })
        : false;
      if (!active()) return;
      if (user) {
        stopTheme = observar(
          user,
          "preferencias/noche",
          (dark) => {
            if (active() && typeof dark === "boolean") accountTheme(dark);
          },
          () =>
            report(
              "No se pudo sincronizar el tema. Se usará la preferencia local.",
            ),
        );
        profile = profileSession(
          user,
          active,
          async (message) => {
            try {
              await signOut(auth);
            } catch {
              message.textContent =
                "No se pudo cerrar la sesión. Inténtalo otra vez.";
            }
          },
          value => paintBadge(profileButton, value),
          admin,
        );
        if (!(await profile.completed) || !active()) return;
      } else {
        entry = document.querySelector('#vivi, [data-topic="bienestar"], [data-panel-content]') ? null : guestEntry();
        if (entry) await entry.completed;
        if (!active()) return;
      }
      render(user);
      if (admin) {
        const currentRoute = location.pathname
          .replace(/\.html$/, "")
          .replace(/\/$/, "");
        for (const [href, label] of [
          ["/edicion", "Publicar contenido"],
          ["/admin", "Administración escolar"],
        ]) {
          if (currentRoute === href) continue;
          const a = document.createElement("a");
          a.href = href;
          a.textContent = label;
          a.dataset.adminLink = "";
          menu.prepend(a);
        }
        decorateNavigation(menu);
      }
      await ready(
        user,
        admin,
        active,
        user ? profile?.course() : guestCourse(),
      );
    });
  persistentSession
    .catch(() => {
      report("Este navegador no permitió conservar la sesión al cerrarlo.");
    })
    .then(watch);
}
