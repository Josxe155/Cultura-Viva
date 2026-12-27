import { allowedPage, allowedSection } from "./secciones.js";
import { db } from "/js/firebase-client.js?v=menu-editor1";
import { doc, setDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const visited = new Set();
const pending = new Map();

export function countVisitor(user) {
  if (!user?.emailVerified || window !== top || !allowedPage(page)) return;
  const uid = user.uid;
  if (visited.has(uid)) return;
  const key = "cv-visita-cuenta-v1:" + uid;
  try {
    if (localStorage.getItem(key) === "1") return;
  } catch {}
  if (pending.has(uid)) {
    visitReady = pending.get(uid);
    return;
  }

  // La misma cuenta escribe siempre en el mismo documento, incluso con un navegador nuevo.
  visitReady = setDoc(doc(db, "visitasPorCuenta", uid), { visita: 1 })
    .then(() => {
      visited.add(uid);
      try { localStorage.setItem(key, "1"); } catch {}
    })
    .catch(() => {}) // El contador se reintenta al volver a entrar.
    .finally(() => pending.delete(uid));
  pending.set(uid, visitReady);
}

const route = location.pathname.slice(1).replace(/\.html$/, "");
const page = !route || route === "index" ? "inicio" : route;
const sent = new Set();
let frame;
const queue = [];
let ready = false;
export let visitReady = Promise.resolve();
function send(name) {
  if (!frame || sent.has(name)) return;
  sent.add(name);
  if (ready) frame.contentWindow.postMessage(name, location.origin);
  else queue.push(name);
}
export function section(name) {
  if (allowedSection(name)) send(name);
}

export function startMetrics() {
  if (window !== top || frame || !allowedPage(page)) return;
  if (navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;
  frame = document.createElement("iframe");
  frame.hidden = true;
  frame.title = "Estadísticas";
  frame.referrerPolicy = "no-referrer";
  frame.src = "/assets/medicion.html";
  frame.onload = () => {
    ready = true;
    for (const name of queue.splice(0)) frame.contentWindow.postMessage(name, location.origin);
  };
  if (performance.getEntriesByType("navigation")[0]?.type !== "reload") send(page);
  document.body.append(frame);
}
