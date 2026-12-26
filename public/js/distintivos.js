import { db } from "/js/firebase-client.js?v=menu-editor1";
import {
  doc, onSnapshot,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Presentación exclusivamente. La autorización sigue en adminConfig/admins.
const labels = {
  administrador: ["Administrador", "M12 2 3 6v6q1 7 9 10 8-3 9-10V6Z M7 12l3 3 7-7"],
  creador: ["Creador", "M3 6l5 5 4-8 4 8 5-5-2 11H5Z M6 21h12"],
};
const badgeRef = uid => doc(db, "distintivos", uid);

export function paintBadge(target, type) {
  target.querySelector(".cv-admin-badge")?.remove();
  if (!Object.hasOwn(labels, type)) return;
  const [name, path] = labels[type];
  const mark = document.createElement("span");
  mark.className = "cv-admin-badge";
  mark.dataset.distintivo = type;
  mark.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2"/></svg>${name}`;
  const email = target.querySelector(".cv-email");
  if (email) email.after(mark);
  else target.append(mark);
}

export function watchBadge(uid, update) {
  return onSnapshot(badgeRef(uid), snap => update(snap.data()?.tipo), () => update(null));
}
