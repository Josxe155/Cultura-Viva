import { db } from "/js/firebase-client.js?v=menu-editor1";
import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const ref = (uid) => doc(db, "fondosPerfil", uid);

function paint(cover, src) {
  cover.style.backgroundImage = src ? 'url("' + src + '")' : "";
}

export async function loadCover(cover, uid) {
  const src = (await getDoc(ref(uid))).data()?.imagen;
  if (!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(src)) return "";
  paint(cover, src);
  return src;
}

export function editCover(profile, uid) {
  const cover = profile.querySelector(".rank-cover");
  const open = cover.querySelector("button");
  let saved;
  open.onclick = async () => {
    open.disabled = true;
    try {
      saved ??= await loadCover(cover, uid);
      if (profile.open && cover.isConnected) manage();
    } catch {
      open.textContent = "Reintentar";
    } finally {
      open.disabled = false;
    }
  };
  loadCover(cover, uid)
    .then((src) => (saved = src))
    .catch(() => {})
    .finally(() => (open.disabled = false));

  function manage() {
    const box = document.createElement("dialog");
    box.className = "cover-tools";
    box.setAttribute("aria-labelledby", "cover-title");
    box.innerHTML = `<button class="cv-dismiss" aria-label="Cerrar fondo">×</button>
      <h2 id="cover-title">Fondo de perfil</h2>
      <div class="rank-cover"></div>
      <label hidden>Ajustar encuadre<input type="range" min="0" max="100" value="50"></label>
      <p>Si participas en el ranking, los demás podrán ver tu fondo. Evita incluir datos personales.</p>
      <input type="file" hidden accept="image/jpeg,image/png,image/webp">
      <div class="cover-actions">
        <button data-pick></button><button data-view-cover>Ver fondo</button>
        <button data-remove>Eliminar fondo</button>
        <button data-save hidden>Guardar fondo</button>
        <button data-cancel hidden>Cancelar</button>
      </div><small role="status"></small>`;
    profile.append(box);
    const el = (selector) => box.querySelector(selector);
    const preview = el(".rank-cover"),
      file = el("[type=file]"),
      slider = el("[type=range]");
    const pick = el("[data-pick]"),
      remove = el("[data-remove]"),
      view = el("[data-view-cover]");
    const save = el("[data-save]"),
      cancel = el("[data-cancel]"),
      status = el("small");
    let staged,
      bitmap,
      busy = false;
    const reset = () => {
      bitmap?.close();
      bitmap = null;
      staged = undefined;
      slider.parentElement.hidden = save.hidden = cancel.hidden = true;
      pick.hidden = false;
      remove.hidden = view.hidden = !saved;
      pick.textContent = saved ? "Cambiar fondo" : "Añadir fondo";
      paint(preview, saved);
      status.textContent = "JPG, PNG o WebP · Hasta 10 MB";
    };
    reset();
    box.onclose = () => {
      bitmap?.close();
      box.remove();
    };
    box.oncancel = (e) => {
      if (busy) e.preventDefault();
    };
    el(".cv-dismiss").onclick = () => box.close();
    pick.onclick = () => file.click();
    view.onclick = () => {
      const zoom = document.createElement("dialog");
      zoom.className = "cover-view";
      zoom.setAttribute("aria-label", "Fondo de perfil");
      zoom.innerHTML =
        '<img alt="Tu fondo de perfil"><button class="cv-dismiss" aria-label="Cerrar imagen">×</button>';
      zoom.querySelector("img").src = saved;
      zoom.onclick = () => zoom.close();
      zoom.onclose = () => zoom.remove();
      box.append(zoom);
      zoom.showModal();
    };
    function stage(src) {
      staged = src;
      paint(preview, src);
      save.hidden = cancel.hidden = false;
      pick.hidden = remove.hidden = view.hidden = true;
      save.textContent = src ? "Guardar fondo" : "Confirmar eliminación";
      status.textContent = src ? "Vista previa" : "Se restaurará el fondo original.";
    }
    remove.onclick = () => stage("");
    cancel.onclick = reset;
    function lock(flag) {
      busy = flag;
      box.querySelectorAll("button,input").forEach((b) => (b.disabled = flag));
    }
    file.onchange = async () => {
      const image = file.files[0];
      file.value = "";
      if (!image) return;
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(image.type) ||
        image.size > 10 * 1024 * 1024
      ) {
        status.textContent = "Elige una imagen JPG, PNG o WebP de hasta 10 MB.";
        return;
      }
      lock(true);
      try {
        bitmap = await createImageBitmap(image);
        if (!box.open) return bitmap.close();
        const canvas = document.createElement("canvas");
        const w = bitmap.width,
          h = bitmap.height;
        const sw = Math.min(w, h * 3),
          sh = sw / 3;
        slider.value = 50;
        slider.parentElement.hidden = sw === w && sh === h;
        slider.oninput = () => {
          const offset = slider.value / 100;
          for (const width of [1080, 780, 540, 360]) {
            canvas.width = width;
            canvas.height = width / 3;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#125944";
            ctx.fillRect(0, 0, width, width / 3);
            ctx.drawImage(bitmap, (w - sw) * offset, (h - sh) * offset, sw, sh, 0, 0, width, width / 3);
            const src = canvas.toDataURL("image/jpeg", 0.81);
            if (src.length <= 110000) return stage(src);
          }
          throw Error();
        };
        slider.oninput();
      } catch {
        reset();
        status.textContent = "No se pudo abrir esa imagen. Prueba con otra.";
      } finally {
        lock(false);
      }
    };
    save.onclick = async () => {
      lock(true);
      status.textContent = "Guardando…";
      try {
        if (staged) await setDoc(ref(uid), { imagen: staged });
        else await deleteDoc(ref(uid));
        saved = staged;
        paint(cover, saved);
        box.close();
      } catch {
        status.textContent = "No se guardó el cambio. Vuelve a intentarlo.";
      } finally {
        lock(false);
      }
    };
    box.showModal();
  }
}
