// Resolución de perfiles públicos. Los proveedores conservan su política de acceso.
const networks = {
  youtube: ["youtube.com", "youtu.be"],
  facebook: ["facebook.com", "fb.com", "fb.me"],
  instagram: ["instagram.com"],
  tiktok: ["tiktok.com"],
  whatsapp: ["whatsapp.com", "wa.me"],
  telegram: ["telegram.me", "t.me"],
  x: ["x.com", "twitter.com"],
  threads: ["threads.net", "threads.com"],
  linkedin: ["linkedin.com", "lnkd.in"],
  pinterest: ["pinterest.com", "pin.it"],
  discord: ["discord.com", "discord.gg"],
  twitch: ["twitch.tv"],
  snapchat: ["snapchat.com"],
  bluesky: ["bsky.app"],
};
const email = /^[^\s@?&#/\\]+@[^\s@?&#/\\]+\.[^\s@?&#/\\]+$/;
const hostMatches = (host, domain) => host === domain || host.endsWith("." + domain);

export function channelInput(raw) {
  const value = raw.trim().replace(/^mailto:/i, "");
  if (value.length <= 254 && email.test(value)) return { key: "correo", value };
  try {
    const web = new URL(/^[a-z][\w+.-]*:/i.test(value) ? value : "https://" + value);
    if (web.href.length > 1024 || web.protocol !== "https:" ||
        web.username || web.password || !web.hostname.includes(".")) return null;
    const match = Object.entries(networks).find(([, hosts]) => hosts.some(host => hostMatches(web.hostname, host)));
    return { key: match?.[0] || "web", value: web.href };
  } catch {
    return null;
  }
}

export function profileLabel(key, value) {
  if (key === "correo") return value;
  try {
    const url = new URL(value);
    const parts = url.pathname.split("/").filter(Boolean);
    const handle = parts.find(part => part.startsWith("@")) ||
      (key === "bluesky" && parts[0] === "profile" ? parts[1] : null) ||
      (["linkedin","youtube","facebook","telegram"].includes(key) &&
       ["in","company","c","user","pages","s"].includes(parts[0]) ? parts[1] : null);
    const generic = ["watch","channel","shorts","live","p","reel","reels","share","joinchat","invite","profile.php"];
    const user = handle || (parts[0] && !generic.includes(parts[0]) && (key !== "web" || url.hostname === "github.com") ? parts[0] : null);
    return (user || url.hostname.replace(/^www\./, "")).slice(0, 90);
  } catch {
    return "";
  }
}

function imageLink(value, base) {
  if (typeof value !== "string" || !value) return "";
  try {
    const url = new URL(value, base);
    return url.protocol === "https:" && !url.username && !url.password && url.href.length <= 1024
      ? url.href : "";
  } catch {
    return "";
  }
}

function fields(name, description, photo) {
  return {
    nombre: typeof name === "string" ? name.trim().slice(0, 80) : "",
    info: typeof description === "string" ? description.trim().slice(0, 180) : "",
    foto: imageLink(photo),
  };
}

async function get(url, signal, format = "json") {
  const result = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", signal, redirect: "error" });
  if (!result.ok) throw Error();
  return result[format]();
}

export async function publicProfile(key, value, signal, account) {
  if (key === "correo") {
    if (account?.email?.toLowerCase() === value.toLowerCase())
      return fields(account.name, "", account.photo);
    // Gravatar identifica avatares públicos por un hash de la dirección normalizada.
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value.toLowerCase()));
    const hash = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
    try {
      const data = await get("https://api.gravatar.com/v3/profiles/" + hash, signal);
      return fields(data.display_name, data.description, data.avatar_url);
    } catch {
      const avatar = "https://secure.gravatar.com/avatar/" + hash + "?s=128&d=404";
      return fetch(avatar, { credentials: "omit", referrerPolicy: "no-referrer", signal })
        .then(result => fields("", "", result.ok ? avatar : ""))
        .catch(() => fields("", "", ""));
    }
  }

  const url = new URL(value);
  const parts = url.pathname.split("/").filter(Boolean);
  const root = url.hostname.replace(/^(www|m)\./, "");
  if (key === "bluesky" && root === "bsky.app" && parts[0] === "profile" && parts[1]) {
    const data = await get("https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=" + encodeURIComponent(parts[1]), signal);
    return fields(data.displayName || data.handle, data.description, data.avatar);
  }
  if (key === "web" && root === "github.com" && parts.length === 1 && /^[a-z\d-]+$/i.test(parts[0])) {
    const data = await get("https://api.github.com/users/" + encodeURIComponent(parts[0]), signal);
    return fields(data.name || data.login, data.bio, data.avatar_url);
  }
  if (key === "tiktok" && root === "tiktok.com" && parts[0]?.startsWith("@") && parts.length === 1) {
    try {
      const data = await get("https://www.tiktok.com/oembed?url=" + encodeURIComponent("https://www.tiktok.com/" + parts[0]), signal);
      const card = fields(data.author_name, data.description, data.author_avatar_url || data.avatar_url);
      if (card.foto) return card;
      try {
        const meta = await pageProfile(url, signal);
        return { ...card, nombre: meta.nombre || card.nombre, info: meta.info || card.info, foto: meta.foto };
      } catch {
        return card;
      }
    } catch {
      return pageProfile(url, signal);
    }
  }
  if (key === "youtube" && ["youtube.com", "youtu.be"].includes(root)) {
    const id = root === "youtu.be" ? parts[0] : parts[0] === "watch" ? url.searchParams.get("v") :
      ["shorts", "live"].includes(parts[0]) ? parts[1] : null;
    if (/^[\w-]{11}$/.test(id)) {
      const data = await get("https://www.youtube.com/oembed?format=json&url=" +
        encodeURIComponent("https://www.youtube.com/watch?v=" + id), signal);
      // La miniatura del video pertenece al contenido, no al perfil.
      return fields(data.author_name, "", "");
    }
  }
  if (networks[key]?.some(host => hostMatches(url.hostname, host)) &&
      !["whatsapp","discord"].includes(key)) return pageProfile(url, signal);
  return fields("", "", "");
}

async function pageProfile(url, signal) {
  // Una plantilla mantiene inertes los scripts y recursos del documento remoto.
  const markup = await get(url.href, signal, "text");
  if (markup.length > 4000000) throw Error();
  const template = document.createElement("template");
  template.innerHTML = markup;
  const meta = (property) => template.content.querySelector('meta[property="' + property + '"]')?.content;
  const profilePage = meta("og:type") === "profile";
  const socialProfile = /^(?:www\.)?youtube\.com$/.test(url.hostname) &&
    /^\/(?:@[^/]+|(?:channel|c|user)\/[^/]+)\/?$/.test(url.pathname);
  const avatar = meta("profile:image") || (profilePage || socialProfile ? meta("og:image") : "");
  return fields(meta("og:title"), meta("og:description"), imageLink(avatar, url.href));
}
