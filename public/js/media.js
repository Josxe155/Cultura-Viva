import { db } from "/js/firebase-client.js?v=menu-editor1";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const cache = new Map();
const prefix = location.origin + "/assets/media.svg#cv-";
const chunkSize = 131072;

export async function compressImage(file, maxLength = 7 * chunkSize) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 8 * 1024 * 1024
  )
    throw Error("Elige JPG, PNG o WebP de hasta 8 MB.");
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  let data;
  for (const quality of [0.85, 0.7, 0.55]) {
    data = canvas.toDataURL("image/webp", quality);
    if (data.length <= maxLength) break;
  }
  if (
    !data.startsWith("data:image/webp;base64,") ||
    data.length > maxLength
  )
    throw Error("Reduce la resolución de la imagen e inténtalo de nuevo.");
  return { data, width: canvas.width, height: canvas.height };
}

async function upload(file) {
  const { data, width, height } = await compressImage(file);
  const id = crypto.randomUUID(),
    chunks = [];
  const base64 = data.split(",")[1];
  for (let i = 0; i < base64.length; i += chunkSize)
    chunks.push(base64.slice(i, i + chunkSize));
  await setDoc(doc(db, "imagenes", id), {
    chunks,
    width,
    height,
    type: "image/webp",
    createdAt: serverTimestamp(),
  });
  cache.set(id, Promise.resolve(data));
  return prefix + id;
}

export function picker(label, onUpload) {
  const box = document.createElement("div");
  box.className = "cv-upload";
  const title = document.createElement("label"),
    input = document.createElement("input"),
    status = document.createElement("small");
  title.textContent = label;
  input.type = "file";
  input.accept = "image/jpeg,image/png,image/webp";
  status.setAttribute("role", "status");
  status.textContent = "Al elegirla se guardará como imagen pública.";
  title.append(input);
  box.append(title, status);
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    input.disabled = true;
    status.textContent = "Subiendo…";
    try {
      const url = await upload(file);
      await onUpload(url);
      status.textContent = "Imagen subida. Guarda los cambios para usarla.";
    } catch (error) {
      status.textContent = error.code
        ? "No se pudo subir. Comprueba tu acceso y la conexión."
        : error.message;
    } finally {
      input.value = "";
      input.disabled = false;
    }
  };
  return box;
}

export function attachPicker(field, label) {
  field.after(
    picker(label, (url) => {
      field.value = url;
    }),
  );
}

export async function hydrateMedia(root = document) {
  await Promise.all(
    [
      ...root.querySelectorAll(
        'img[src*="media.svg#cv-"],link[rel="icon"][href*="media.svg#cv-"]',
      ),
    ].map(async (el) => {
      const url = el.src || el.href;
      if (!url.startsWith(prefix)) return;
      const id = url.slice(prefix.length);
      if (!/^[a-f0-9-]{36}$/.test(id)) return;
      if (!cache.has(id))
        cache.set(
          id,
          getDoc(doc(db, "imagenes", id)).then((snapshot) => {
            const data = snapshot.data();
            if (data?.type !== "image/webp" || !Array.isArray(data.chunks))
              throw Error("Imagen no disponible");
            return "data:image/webp;base64," + data.chunks.join("");
          }),
        );
      try {
        const src = await cache.get(id);
        if ((el.src || el.href) !== url) return;
        if (el.tagName === "IMG") el.srcset = src;
        else {
          el.type = "image/webp";
          el.href = src;
        }
      } catch {
        cache.delete(id);
        el.title = "No se pudo cargar la imagen";
      }
    }),
  );
}

// Las previsualizaciones nunca forman parte del HTML guardado.
export function layoutSource(html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  if (template.content.querySelector(".topic-controls")) {
    template.content
      .querySelectorAll(".topic-controls")
      .forEach((node) => node.remove());
    template.content
      .querySelectorAll(".site-card[hidden]")
      .forEach((node) => (node.hidden = false));
  }
  template.content
    .querySelectorAll('img[src*="media.svg#cv-"]')
    .forEach((el) => el.removeAttribute("srcset"));
  return template.innerHTML;
}
