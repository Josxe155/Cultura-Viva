import { googlePhoto } from "./google-photo.js?v=perfil-foto1";
import { compressImage } from "/js/media.js?v=menu-editor1";

import { makeIcon } from "/js/icons.js?v=menu-editor1";
import { auth, db } from "/js/firebase-client.js?v=menu-editor1";
import {
  doc,
  getDoc,
  runTransaction,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const channels = {
  correo: "Correo electrónico",
  youtube: "YouTube",
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  x: "X",
  threads: "Threads",
  linkedin: "LinkedIn",
  pinterest: "Pinterest",
  discord: "Discord",
  twitch: "Twitch",
  snapchat: "Snapchat",
  bluesky: "Bluesky",
  web: "Sitio web",
};
function address(key, value) {
  if (!value || typeof value !== "string") return "";
  if (key === "correo")
    return /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(value)
      ? "mailto:" + value
      : "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : "";
  } catch {
    return "";
  }
}
function channel(raw) {
  if (typeof raw === "string") return { url: raw };
  return Object.fromEntries(
    ["url", "nombre", "info", "foto"].map((k) => [
      k,
      typeof raw?.[k] === "string" ? raw[k] : "",
    ]),
  );
}
function identity(key, value) {
  if (key === "correo") return value;
  const url = new URL(value);
  const part = url.pathname.split("/").filter(Boolean);
  const handle = part.find((p) => p.startsWith("@"));
  return (
    handle ||
    [url.hostname.replace(/^www\./, ""), ...part].join("/").slice(0, 90)
  );
}
function picture(src) {
  return typeof src === "string" &&
    (/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(src) ||
      address("web", src))
    ? src
    : "";
}
function card(key, data) {
  const link = document.createElement("a");
  link.href = address(key, data.url);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.className = "channel-card";
  const avatar = document.createElement("b");
  avatar.setAttribute("aria-hidden", "true");
  avatar.append(
    makeIcon(
      key === "correo" ? "mail" : key === "whatsapp" ? "phone" : "globe",
    ),
  );
  if (picture(data.foto)) {
    const img = new Image(52, 52);
    img.alt = "";
    img.referrerPolicy = "no-referrer";
    img.onerror = () => img.remove();
    img.src = data.foto;
    avatar.append(img);
  }
  const copy = document.createElement("span");
  const network = document.createElement("small");
  network.textContent = channels[key];
  const name = document.createElement("strong");
  const handle = identity(key, data.url);
  name.textContent = data.nombre || handle;
  copy.append(network, name);
  if (data.nombre && handle !== data.nombre) {
    const extra = document.createElement("span");
    extra.textContent = handle;
    copy.append(extra);
  }
  if (data.info) {
    const desc = document.createElement("span");
    desc.textContent = data.info;
    copy.append(desc);
  }
  link.append(avatar, copy);
  return link;
}

// Consultar únicamente servicios públicos oficiales, sin cookies ni intermediarios.
function lookup(key, href) {
  if (!href || key === "correo") return;
  const url = new URL(href);
  const host = url.hostname.replace(/^(www|m)\./, "");
  const path = url.pathname.split("/").filter(Boolean);
  if (
    key === "bluesky" &&
    host === "bsky.app" &&
    path[0] === "profile" &&
    path[1]
  )
    return (
      "https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=" +
      encodeURIComponent(path[1])
    );
  if (key === "tiktok" && host === "tiktok.com" && path[0]?.startsWith("@"))
    return (
      "https://www.tiktok.com/oembed?url=" +
      encodeURIComponent("https://www.tiktok.com/" + path[0])
    );
  if (key === "youtube" && ["youtube.com", "youtu.be"].includes(host)) {
    const id =
      host === "youtu.be"
        ? path[0]
        : path[0] === "watch"
          ? url.searchParams.get("v")
          : ["shorts", "live"].includes(path[0])
            ? path[1]
            : null;
    if (/^[\w-]{11}$/.test(id))
      return (
        "https://www.youtube.com/oembed?format=json&url=" +
        encodeURIComponent("https://www.youtube.com/watch?v=" + id)
      );
  }
}
async function fetchProfile(endpoint) {
  const result = await fetch(endpoint, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(8000),
  });
  if (!result.ok) throw Error();
  const data = await result.json();
  const nombre = data.displayName || data.author_name || data.handle;
  if (typeof nombre !== "string" || !nombre) throw Error();
  return {
    nombre: nombre.slice(0, 80),
    info: String(data.description || data.title || "").slice(0, 180),
    foto: picture(data.avatar || data.thumbnail_url),
  };
}

function editor(root, ref, saved, active) {
  const form = document.createElement("form");
  form.className = "network-form";
  form.innerHTML = `
    <p>Selecciona un canal para configurar su ficha pública en Contacto.</p>
    <div class="network-list" role="group" aria-label="Canales"></div>
    <label><span id="channelLabel"></span><input id="channelURL" autocomplete="off"></label>
    <div class="profile-source"><button type="button" id="findProfile">Consultar perfil</button><small></small></div>
    <label>Nombre visible<input name="nombre" maxlength="80" placeholder="Cultura Viva"></label>
    <label>Descripción<textarea name="info" rows="2" maxlength="180" placeholder="Qué encontrará la comunidad"></textarea></label>
    <div class="photo-row"><label class="upload-channel">Subir foto<input type="file" accept="image/jpeg,image/png,image/webp"></label>
      <button id="clearPhoto" type="button">Quitar foto</button></div>
    <div class="channel-preview" aria-label="Vista previa"></div>
    <p role="status" aria-live="polite"></p>
    <div class="network-actions"><button type="button" id="clearChannel">Retirar canal</button><button type="submit" class="btn">Guardar cambios</button></div>`;
  const el = (s) => form.querySelector(s);
  const url = el("#channelURL"),
    name = el("[name=nombre]"),
    info = el("[name=info]"),
    status = el("[role=status]"),
    preview = el(".channel-preview"),
    find = el("#findProfile"),
    file = el("[type=file]");
  const drafts = {},
    buttons = {},
    dirty = new Set();
  let key,
    revision = 0,
    importing = false;
  function render() {
    const data = drafts[key],
      href = address(key, data.url);
    const google =
      key === "correo" &&
      href &&
      auth.currentUser?.email?.toLowerCase() === data.url.toLowerCase() &&
      googlePhoto(auth.currentUser);
    const endpoint = lookup(key, href);
    find.hidden = !google && !endpoint;
    find.textContent = google
      ? "Usar mi foto de Google"
      : "Consultar datos públicos";
    el(".profile-source small").textContent = google
      ? "Tu foto será pública al guardar."
      : endpoint
        ? "Puedes importar el nombre y la imagen que facilite la red."
        : key === "correo"
          ? "Para usar tu foto de Google, escribe el correo de tu sesión. Para otra dirección, sube una imagen."
          : "Se mostrará el usuario o la dirección del enlace. Puedes personalizar la ficha.";
    el("#clearPhoto").hidden = !data.foto;
    el("#clearChannel").disabled = !data.url && !saved[key];
    preview.replaceChildren();
    if (href) preview.append(card(key, data));
    else
      preview.textContent = data.url
        ? "Revisa la dirección antes de guardar."
        : "La vista previa aparecerá al escribir la dirección.";
    for (const [k, b] of Object.entries(buttons)) {
      b.setAttribute("aria-pressed", String(k === key));
      b.title = dirty.has(k)
        ? "Cambios pendientes"
        : drafts[k].url
          ? "Configurado"
          : "Sin configurar";
      b.classList.toggle("configured", !!drafts[k].url);
      b.classList.toggle("modified", dirty.has(k));
    }
  }
  function show(k) {
    key = k;
    revision++;
    importing = false;
    status.textContent = "";
    const data = drafts[key],
      mail = k === "correo";
    el("#channelLabel").textContent = mail
      ? channels[k]
      : "Enlace de " + channels[k];
    url.name = k;
    url.type = mail ? "email" : "url";
    url.maxLength = mail ? 254 : 1024;
    url.placeholder = mail ? "nombre@ejemplo.com" : "https://…";
    url.value = data.url;
    name.value = data.nombre || "";
    info.value = data.info || "";
    render();
  }
  function change() {
    dirty.add(key);
    revision++;
    importing = false;
    status.textContent = "";
    render();
  }
  for (const [k, label] of Object.entries(channels)) {
    drafts[k] = channel(saved[k]);
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.onclick = () => show(k);
    buttons[k] = b;
    el(".network-list").append(b);
  }
  url.oninput = () => {
    const value = url.value.trim();
    if (value !== drafts[key].url) {
      if (drafts[key].url && drafts[key].foto === googlePhoto(auth.currentUser))
        drafts[key].foto = "";
      drafts[key].url = value;
      if (!value) {
        drafts[key] = { url: "" };
        name.value = info.value = "";
      }
      change();
    }
  };
  name.oninput = () => {
    drafts[key].nombre = name.value;
    change();
  };
  info.oninput = () => {
    drafts[key].info = info.value;
    change();
  };
  el("#clearPhoto").onclick = () => {
    drafts[key].foto = "";
    change();
  };
  el("#clearChannel").onclick = () => {
    drafts[key] = { url: "" };
    dirty.add(key);
    show(key);
    status.textContent = "El canal se retirará al guardar.";
  };
  async function importData(get) {
    const version = ++revision;
    importing = true;
    status.textContent = "Preparando la vista previa…";
    try {
      const data = await get();
      if (!active() || version !== revision) return;
      for (const k of ["nombre", "info", "foto"])
        if (data[k]) drafts[key][k] = data[k];
      dirty.add(key);
      show(key);
      status.textContent = "Revisa la ficha antes de guardar.";
    } catch (error) {
      if (version === revision) importing = false;
      if (active() && version === revision)
        status.textContent =
          "No se pudo importar. Escribe los datos o sube una imagen JPG, PNG o WebP de hasta 8 MB.";
    }
  }
  find.onclick = () =>
    importData(() =>
      key === "correo"
        ? { foto: googlePhoto(auth.currentUser) }
        : fetchProfile(lookup(key, drafts[key].url)),
    );
  file.onchange = () => {
    const selected = file.files[0];
    file.value = "";
    if (selected)
      void importData(async () => ({
        foto: (await compressImage(selected, 40000, 200)).data,
      }));
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (importing) {
      status.textContent = "Espera a que se complete la vista previa.";
      return;
    }
    if (!active() || !dirty.size) {
      status.textContent = "No hay cambios pendientes.";
      return;
    }
    for (const k of dirty) {
      const d = drafts[k];
      if (
        (d.url && !address(k, d.url)) ||
        (!d.url && (d.foto || d.nombre || d.info))
      ) {
        show(k);
        status.textContent =
          k === "correo"
            ? "Revisa el correo electrónico."
            : "Añade un enlace HTTPS válido.";
        url.focus();
        return;
      }
    }
    revision++;
    status.textContent = "Guardando…";
    const controls = [...form.elements].filter((c) => !c.disabled);
    controls.forEach((c) => (c.disabled = true));
    try {
      const updated = await runTransaction(db, async (tx) => {
        const values = (await tx.get(ref)).data() || {};
        if (!active()) throw Error();
        for (const k of dirty) {
          if (
            JSON.stringify(channel(values[k])) !==
            JSON.stringify(channel(saved[k]))
          )
            throw Error("conflict");
          const d = drafts[k];
          if (!d.url) delete values[k];
          else
            values[k] =
              d.foto || d.nombre || d.info
                ? {
                    url: d.url,
                    nombre: d.nombre?.trim() || "",
                    info: d.info?.trim() || "",
                    foto: d.foto || "",
                  }
                : d.url;
        }
        tx.set(ref, values);
        return values;
      });
      if (!active()) return;
      saved = updated;
      dirty.clear();
      for (const k of Object.keys(channels)) drafts[k] = channel(saved[k]);
      show(key);
      status.textContent = "Canales actualizados en Contacto.";
    } catch (error) {
      status.textContent =
        error.message === "conflict"
          ? "Otro administrador actualizó este canal. Recarga la página para ver su versión."
          : "No se guardaron los cambios. Inténtalo otra vez.";
    } finally {
      controls.forEach((c) => (c.disabled = false));
      render();
    }
  };
  show("correo");
  root.replaceChildren(form);
}
export async function channelsView(root, admin = false, active = () => true) {
  const ref = doc(db, "canales", "oficiales");
  root.textContent = "Cargando canales…";
  try {
    const data = (await getDoc(ref)).data() || {};
    if (!active()) return;
    if (admin) return editor(root, ref, data, active);
    const box = document.createElement("div");
    box.className = "channels";
    for (const key of Object.keys(channels)) {
      const entry = channel(data[key]);
      if (address(key, entry.url)) box.append(card(key, entry));
    }
    if (!box.childElementCount)
      box.textContent =
        "Próximamente encontrarás aquí el correo y las redes oficiales de Cultura Viva.";
    root.replaceChildren(box);
  } catch {
    if (active())
      root.textContent =
        "No se pudieron consultar los canales. Vuelve a intentarlo.";
  }
}
