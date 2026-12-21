import { guardar, observar } from "./viva-db.js";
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
  function applyTheme(dark) {
    document.documentElement.classList.toggle("noche", dark);
    const input = document.querySelector(".preferencias input");
    if (input) input.checked = dark;
    try {
      localStorage.setItem("cv-noche", dark ? "1" : "0");
    } catch {}
  }
  const config = document.createElement("button");
  config.type = "button";
  config.className = "cv-config";
  config.textContent = "Configuración";
  config.onclick = () => {
    if (menu.classList.contains("open")) toggle.click();
    const modal = document.createElement("dialog");
    modal.className = "preferencias";
    modal.innerHTML =
      '<h2>Configuración</h2><label><input type="checkbox"> Modo oscuro</label><p>Se recordará en este dispositivo.</p><form method="dialog"><button class="btn">Listo</button></form>';
    const mode = modal.querySelector("input");
    mode.checked = document.documentElement.classList.contains("noche");
    const note = modal.querySelector("p");
    note.setAttribute("role", "status");
    if (current)
      note.textContent = "El modo oscuro se sincroniza con tu cuenta.";
    mode.onchange = async () => {
      const dark = mode.checked;
      applyTheme(dark);
      if (!current) return;
      note.textContent = "Guardando en tu cuenta…";
      try {
        await guardar(current, "preferencias/noche", dark);
        note.textContent = "Preferencia guardada en tu cuenta.";
      } catch {
        note.textContent = "No se pudo sincronizar. Inténtalo de nuevo.";
      }
    };
    const options = document.createElement("fieldset");
    options.innerHTML = "<legend>En este dispositivo</legend>";
    for (const [key, label, inverted] of [
      ["sin-vivi","Efectos de Vivi",true],
      ["sin-jardin","Sonidos del jardín",true],
      ["menos-movimiento","Reducir animaciones",false],
      ["letra-grande","Texto más grande",false],
    ]) {
      const row=document.createElement("label");
      const input=document.createElement("input");
      input.type="checkbox";
      input.checked=document.documentElement.classList.contains(key)!==inverted;
      input.onchange=()=>{
        const value=input.checked!==inverted;
        document.documentElement.classList.toggle(key,value);
        try { localStorage.setItem("cv-"+key,value?"1":"0"); }
        catch { note.textContent="El cambio durará hasta que recargues la página."; }
      };
      row.append(input," "+label);
      options.append(row);
    }
    const voice = document.createElement("label");
    voice.innerHTML = 'Ritmo de voz de Vivi <select><option value="0.85">Pausado</option><option value="1" selected>Natural</option><option value="1.15">Ágil</option></select>';
    const rate = voice.querySelector("select");
    try {rate.value=localStorage.getItem("cv-voz-ritmo")||"1"} catch {}
    rate.onchange=()=>{
      try { localStorage.setItem("cv-voz-ritmo",rate.value); }
      catch {note.textContent="No se pudo guardar el ritmo de voz.";}
    };
    options.append(voice);
    modal.querySelector("form").before(options);
    document.body.append(modal);
    modal.onclose = () => modal.remove();
    modal.showModal();
  };
  let profile, entry;
  profileButton.onclick = shortcut.onclick = () => {
    if (menu.classList.contains("open")) toggle.click();
    profile?.open();
  };
  for (const [href, label] of [
    ["/aula", "Aula de práctica"],
    ["/compromiso", "Mi compromiso"],
    ["/contacto", "Contacto"],
    ["/contacto#buzon", "Buzón de sugerencias"],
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
    menu.prepend(config);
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
      if (user) {
        stopTheme = observar(
          user,
          "preferencias/noche",
          (dark) => {
            if (active() && typeof dark === "boolean") applyTheme(dark);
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
          () => render(user),
        );
        if (!(await profile.completed) || !active()) return;
      } else {
        entry = document.querySelector('#vivi, [data-topic="bienestar"]') ? null : guestEntry();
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
      if (admin) {
        const currentRoute = location.pathname
          .replace(/\.html$/, "")
          .replace(/\/$/, "");
        for (const [href, label] of [
          ["/edicion", "Edición del sitio"],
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
