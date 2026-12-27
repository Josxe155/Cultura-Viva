import { channelInput, profileLabel, publicProfile } from "./perfiles-publicos.mjs";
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
  const handle = profileLabel(key, data.url);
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

function editor(root, ref, saved, active) {
  const form = document.createElement("form");
  form.className = "network-form";
  form.innerHTML = `
    <p>Pega el enlace del perfil o escribe el correo. La ficha se completará con los datos públicos disponibles.</p>
    <div class="network-list" role="group" aria-label="Canales"></div>
    <label><span id="channelLabel"></span><input id="channelURL" autocomplete="off"></label>
    <small class="profile-source"></small>
    <div class="photo-row"><label class="upload-channel">Elegir foto<input type="file" accept="image/jpeg,image/png,image/webp"></label>
      <button id="clearPhoto" type="button">Quitar foto</button></div>
    <div class="channel-preview" aria-label="Vista previa"></div>
    <p role="status" aria-live="polite"></p>
    <div class="network-actions"><button type="button" id="clearChannel">Retirar canal</button><button type="submit" class="btn">Guardar cambios</button></div>`;
  const el = (s) => form.querySelector(s);
  const url = el("#channelURL"),
    status = el("[role=status]"),
    preview = el(".channel-preview"),
    file = el("[type=file]");
  const drafts = {},
    buttons = {},
    dirty = new Set();
  const jobs = new Map();
  const uploads = new Map();
  const manualPhotos = new WeakSet();
  let key;
  let saving = false;
  function render() {
    const data = drafts[key],
      href = address(key, data.url);
    el(".profile-source").textContent = jobs.has(key)
      ? "Consultando el perfil…"
      : href && !data.foto
        ? "Si el perfil no tiene una foto pública disponible, puedes añadir una."
        : "";
    if (!saving) file.disabled = !href;
    el(".profile-source").hidden = !el(".profile-source").textContent;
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
    status.textContent = "";
    const data = drafts[key],
      mail = k === "correo";
    el("#channelLabel").textContent = mail
      ? "Correo electrónico o enlace"
      : "Enlace de " + channels[k];
    url.name = k;
    url.type = "text";
    url.inputMode = mail ? "email" : "url";
    url.maxLength = 1024;
    url.placeholder = mail ? "nombre@ejemplo.com o https://…" : "https://…";
    url.value = data.url;
    render();
  }
  function cancelLookup(k) {
    jobs.get(k)?.controller.abort();
    jobs.delete(k);
  }
  function lookupProfile(k, draft) {
    cancelLookup(k);
    if (!address(k, draft.url)) return;
    const controller = new AbortController();
    const job = { controller };
    const timeout = setTimeout(() => controller.abort(), 4500);
    jobs.set(k, job);
    job.promise = (async () => {
      const account = auth.currentUser;
      const data = await publicProfile(
        k, draft.url, controller.signal,
        account && { email: account.email, name: account.displayName, photo: googlePhoto(account) },
      );
      if (!active() || drafts[k] !== draft || controller.signal.aborted) return;
      draft.nombre = data.nombre;
      draft.info = data.info;
      if (!manualPhotos.has(draft)) draft.foto = data.foto;
    })().catch(() => {}).finally(() => {
      clearTimeout(timeout);
      if (jobs.get(k) === job) jobs.delete(k);
      if (active() && key === k && drafts[k] === draft) render();
    });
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
  function commitAddress() {
    const raw = url.value.trim();
    if (raw === drafts[key].url) return;
    const parsed = channelInput(raw);
    const nextKey = parsed?.key || key;
    const value = parsed?.value || raw;
    if (drafts[nextKey].url === value) {
      if (key !== nextKey) show(nextKey);
      return;
    }
    cancelLookup(nextKey);
    const draft = { url: value };
    drafts[nextKey] = draft;
    dirty.add(nextKey);
    if (key !== nextKey) show(nextKey);
    else {
      url.value = value;
      status.textContent = "";
    }
    if (parsed) lookupProfile(nextKey, draft);
    render();
  }
  url.onblur = commitAddress;
  url.oninput = event => {
    if (event.inputType === "insertFromPaste") commitAddress();
  };
  el("#clearPhoto").onclick = () => {
    uploads.delete(drafts[key]);
    manualPhotos.add(drafts[key]);
    drafts[key].foto = "";
    dirty.add(key);
    render();
  };
  el("#clearChannel").onclick = () => {
    cancelLookup(key);
    drafts[key] = { url: "" };
    dirty.add(key);
    show(key);
    status.textContent = "El canal se retirará al guardar.";
  };
  file.onchange = () => {
    const selected = file.files[0];
    file.value = "";
    if (!selected) return;
    const channelKey = key;
    const draft = drafts[channelKey];
    const upload = (async () => {
      const compressed = await compressImage(selected, 40000, 200);
      if (!active() || drafts[channelKey] !== draft || uploads.get(draft) !== upload) return;
      manualPhotos.add(draft);
      draft.foto = compressed.data;
      dirty.add(channelKey);
    })().catch(() => {
      if (active() && key === channelKey && drafts[channelKey] === draft)
        status.textContent = "No se pudo abrir la foto. Sube una imagen JPG, PNG o WebP de hasta 8 MB.";
    }).finally(() => {
      if (uploads.get(draft) === upload) uploads.delete(draft);
      if (active() && key === channelKey && drafts[channelKey] === draft) render();
    });
    uploads.set(draft, upload);
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    commitAddress();
    if (!active() || (!dirty.size && !uploads.size)) {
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
    saving = true;
    status.textContent = "Preparando y guardando los canales…";
    const controls = [...form.elements].filter((c) => !c.disabled);
    controls.forEach((c) => (c.disabled = true));
    try {
      await Promise.all([...uploads.values(), ...Array.from(jobs.values(), job => job.promise)]);
      if (!active()) return;
      if (!dirty.size) return;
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
      saving = false;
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
