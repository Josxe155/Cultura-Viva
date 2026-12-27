import { makeIcon } from "/js/icons.js?v=menu-editor1";
import { db } from "/js/firebase-client.js?v=menu-editor1";
import { doc, getDoc, runTransaction } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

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
  const text = typeof value === "string" ? value.trim() : "";
  if (key === "correo") {
    const email = text.replace(/^mailto:/i, "");
    return /^[^\s@?&#\/\\]+@[^\s@?&#\/\\]+\.[^\s@?&#\/\\]+$/.test(email) ? "mailto:" + email : "";
  }
  if (!text) return "";
  try {
    const url = new URL(/^[a-z][\w+.-]*:/i.test(text) ? text : "https://" + text);
    return url.protocol === "https:" && !url.username && !url.password && url.hostname.includes(".")
      ? url.href : "";
  } catch {
    return "";
  }
}

function channel(raw) {
  // Las fichas antiguas pueden ser un enlace o incluir foto y descripción.
  return {
    url: typeof raw === "string" ? raw : typeof raw?.url === "string" ? raw.url : "",
    nombre: typeof raw?.nombre === "string" ? raw.nombre : "",
  };
}

function logo(key) {
  if (key === "web") {
    const icon = makeIcon("globe");
    icon.setAttribute("aria-hidden", "true");
    return icon;
  }
  const img = new Image();
  img.src = "/assets/redes/" + key + ".svg";
  img.alt = "";
  img.width = 28;
  img.height = 28;
  return img;
}

function card(key, data, href, preview = false) {
  const link = document.createElement(preview ? "div" : "a");
  if (!preview) {
    link.href = href;
    if (key !== "correo") link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  link.className = "channel-card";
  link.dataset.network = key;
  const mark = document.createElement("span");
  mark.className = "channel-mark";
  mark.append(logo(key));

  const copy = document.createElement("span");
  copy.className = "channel-copy";
  const network = document.createElement("small");
  network.textContent = channels[key];
  const name = document.createElement("strong");
  const displayName = data.nombre.trim();
  name.textContent = displayName || (key === "correo" ? href.slice(7) : channels[key]);
  if (name.textContent !== network.textContent) copy.append(network);
  copy.append(name);
  if (key === "correo" && displayName && displayName !== href.slice(7)) {
    const email = document.createElement("span");
    email.className = "channel-email";
    email.textContent = href.slice(7);
    copy.append(email);
  }

  const svg = "http://www.w3.org/2000/svg";
  const arrow = document.createElementNS(svg, "svg");
  arrow.setAttribute("class", "channel-arrow");
  arrow.setAttribute("viewBox", "0 0 24 24");
  arrow.setAttribute("fill", "none");
  arrow.setAttribute("stroke", "currentColor");
  arrow.setAttribute("stroke-width", "1.7");
  arrow.setAttribute("stroke-linecap", "round");
  arrow.setAttribute("stroke-linejoin", "round");
  arrow.setAttribute("aria-hidden", "true");
  const direction = document.createElementNS(svg, "path");
  direction.setAttribute("d", key === "correo" ? "M4 12h15m-6-6 6 6-6 6" : "M6 18 18 6M8 6h10v10");
  arrow.append(direction);
  link.append(mark, copy, arrow);
  return link;
}

function editor(root, ref, saved, active) {
  const form = document.createElement("form");
  form.className = "network-form";
  form.noValidate = true;
  form.innerHTML = `
    <p>Selecciona una plataforma y escribe su enlace y el nombre que se verá en Contacto.</p>
    <div class="network-list" role="group" aria-label="Plataformas"></div>
    <label><span id="channelLabel"></span><input id="channelURL" autocomplete="off"></label>
    <label>Nombre a mostrar<input name="nombre" maxlength="80"></label>
    <div class="channel-preview" aria-label="Vista previa"></div>
    <p role="status"></p>
    <div class="network-actions"><button type="button" id="clearChannel">Retirar canal</button><button type="submit" class="btn">Guardar cambios</button></div>`;
  const el = (selector) => form.querySelector(selector);
  const url = el("#channelURL"), name = el("[name=nombre]");
  const status = el("[role=status]"), preview = el(".channel-preview");
  const drafts = {}, buttons = {}, dirty = new Set();
  let key, saving = false;

  function render() {
    const data = drafts[key];
    const href = address(key, data.url);
    preview.replaceChildren();
    if (href) preview.append(card(key, data, href, true));
    else preview.textContent = data.url ? "Revisa la dirección." : "Añade una dirección para ver la tarjeta.";
    el("#clearChannel").disabled = saving || (!data.url && !saved[key]);
    for (const [id, button] of Object.entries(buttons)) {
      button.setAttribute("aria-pressed", String(id === key));
      button.classList.toggle("configured", Boolean(drafts[id].url));
      button.classList.toggle("modified", dirty.has(id));
    }
  }

  function show(next) {
    key = next;
    const mail = key === "correo";
    el("#channelLabel").textContent = mail ? "Dirección de correo" : "Enlace de " + channels[key];
    url.name = key;
    url.type = mail ? "email" : "url";
    url.maxLength = mail ? 254 : 1024;
    url.placeholder = mail ? "nombre@ejemplo.com" : "https://…";
    url.value = drafts[key].url;
    name.value = drafts[key].nombre;
    name.placeholder = channels[key];
    status.textContent = "";
    render();
  }

  for (const [id, label] of Object.entries(channels)) {
    drafts[id] = channel(saved[id]);
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.network = id;
    button.append(logo(id), label);
    button.onclick = () => show(id);
    el(".network-list").append(button);
    buttons[id] = button;
  }

  function change() {
    drafts[key] = { url: url.value.trim(), nombre: name.value };
    dirty.add(key);
    status.textContent = "";
    render();
  }
  url.oninput = name.oninput = change;
  el("#clearChannel").onclick = () => {
    drafts[key] = { url: "", nombre: "" };
    dirty.add(key);
    show(key);
    status.textContent = "El canal se retirará al guardar.";
  };

  form.onsubmit = async (event) => {
    event.preventDefault();
    if (saving || !active() || !dirty.size) return;
    for (const id of dirty) {
      const data = drafts[id];
      if ((data.url || data.nombre.trim()) && !address(id, data.url)) {
        show(id);
        status.textContent = id === "correo" ? "Escribe un correo válido." : "Escribe un enlace HTTPS válido.";
        url.focus();
        return;
      }
    }

    saving = true;
    status.textContent = "Guardando…";
    const controls = [...form.elements];
    controls.forEach(control => control.disabled = true);
    try {
      const updated = await runTransaction(db, async (tx) => {
        const values = (await tx.get(ref)).data() || {};
        if (!active()) throw Error();
        for (const id of dirty) {
          if (JSON.stringify(channel(values[id])) !== JSON.stringify(channel(saved[id])))
            throw Error("conflict");
          const data = drafts[id];
          const href = address(id, data.url);
          if (!href) delete values[id];
          else values[id] = { url: id === "correo" ? href.slice(7) : href, nombre: data.nombre.trim() };
        }
        tx.set(ref, values);
        return values;
      });
      if (!active()) return;
      saved = updated;
      dirty.clear();
      for (const id of Object.keys(channels)) drafts[id] = channel(saved[id]);
      show(key);
      status.textContent = "Canales actualizados en Contacto.";
    } catch (error) {
      status.textContent = error.message === "conflict"
        ? "Otro administrador guardó cambios en este canal. Vuelve a abrir el editor."
        : "No se guardaron los cambios. Inténtalo otra vez.";
    } finally {
      saving = false;
      controls.forEach(control => control.disabled = false);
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
      const href = address(key, entry.url);
      if (href) box.append(card(key, entry, href));
    }
    if (!box.childElementCount) {
      box.className = "contact-empty";
      box.textContent = "Próximamente encontrarás aquí el correo y las redes oficiales de Cultura Viva.";
    }
    root.replaceChildren(box);
  } catch {
    if (active()) root.textContent = "No se pudieron consultar los canales. Vuelve a intentarlo.";
  }
}
