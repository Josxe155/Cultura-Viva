import { allowedPage, allowedSection } from "./secciones.js";
import { db } from "/js/firebase-client.js?v=menu-editor1";
import { doc, setDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// One anonymous marker per browser. Discard the retry key after acknowledgement.
async function countBrowser() {
  const key = "cv-visita-v1";
  const pending = localStorage.getItem(key);
  if (pending === "ok") return;
  const id = pending || crypto.randomUUID();
  localStorage.setItem(key, id);
  await setDoc(doc(db, "visitasUnicas", id), { visita: 1 });
  localStorage.setItem(key, "ok");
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
  visitReady = (navigator.locks
    ? navigator.locks.request("cv-visita", countBrowser)
    : countBrowser()).catch(() => {}); // A blocked storage provider must never prevent access.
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
