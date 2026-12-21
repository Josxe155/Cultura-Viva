const sprite = "/assets/icons.svg?v=menu-editor1";
const routeIcons = {
  "/": "home",
  "/vivi": "vivi",
  "/bienestar": "heart-pulse",
  "/valores": "heart-handshake",
  "/estilo": "sparkles",
  "/uniforme": "backpack",
  "/festividades": "party",
  "/reciclaje": "recycle",
  "/convivencia": "users",
  "/recursos": "book-open",
  "/aportes": "book-open",
  "/invierno": "cloud-rain",
  "/embarazo": "heart-pulse",
  "/navidad": "gift",
  "/pirotecnia": "fire-off",
  "/areas": "school",
  "/aula": "aula",
  "/compromiso": "compromiso",
  "/buzon": "mail",
  "/contacto": "mail",
  "/admin": "settings",
  "/edicion": "pencil",
};

export function makeIcon(name, className = "icon-svg") {
  if (name === "vivi") {
    const logo = document.createElement("img");
    logo.src = "/assets/vivi.svg";
    logo.alt = "";
    logo.className = className;
    return logo;
  }
  const namespace = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(namespace, "svg");
  icon.classList.add(className);
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(namespace, "use");
  use.setAttribute("href", sprite + "#" + name);
  icon.append(use);
  return icon;
}

export function decorateNavigation(nav) {
  nav?.querySelectorAll("a").forEach((link) => {
    if (link.dataset.iconDecorated) return;
    const route = new URL(link.href, location.href).pathname.replace(/(?:\/index)?\.html$/, "") || "/";
    const label = document.createElement("span");
    label.textContent = link.textContent.trim();
    const badge = document.createElement("span");
    badge.className = "nav-icon-tile";
    badge.setAttribute("aria-hidden", "true");
    badge.append(makeIcon(routeIcons[route] || "book-open", "nav-icon"));
    link.replaceChildren(badge, label);
    link.dataset.iconDecorated = "true";
  });
}
