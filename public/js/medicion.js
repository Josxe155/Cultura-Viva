import { allowedPage, allowedSection } from "./secciones.js";
import { db } from "/js/firebase-client.js?v=menu-editor1";
import { doc, setDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const visitorKey = "cv-visita-v1";
const visitorId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

// La transacción de IndexedDB comparte el marcador entre pestañas sin Web Locks.
function claimWithoutLocks(preferred) {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open("cv-visitas", 1);
    opening.onerror = () => reject(opening.error);
    opening.onupgradeneeded = () => opening.result.createObjectStore("marcadores");
    opening.onsuccess = () => {
      const database = opening.result;
      const transaction = database.transaction("marcadores", "readwrite");
      const store = transaction.objectStore("marcadores");
      const read = store.get(visitorKey);
      let id;
      read.onsuccess = () => {
        id = read.result || preferred || crypto.randomUUID();
        if (!read.result) store.put(id, visitorKey);
      };
      transaction.oncomplete = () => { database.close(); resolve(id); };
      transaction.onabort = () => { database.close(); reject(transaction.error); };
    };
  });
}

async function countBrowser() {
  const stored = localStorage.getItem(visitorKey);
  if (stored === "ok") return;
  const pending = visitorId.test(stored || "") ? stored : "";
  const id = navigator.locks ? pending || crypto.randomUUID() : await claimWithoutLocks(pending);
  localStorage.setItem(visitorKey, id);
  await setDoc(doc(db, "visitasUnicas", id), { visita: 1 });
  localStorage.setItem(visitorKey, "ok");
}

const route = location.pathname.slice(1).replace(/\.html$/, "");
const page = !route || route === "index" ? "inicio" : route;
const sent = new Set();
let frame;
const queue = [];
let ready = false;
let started = false;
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
  if (window !== top || started || !allowedPage(page)) return;
  started = true;
  visitReady = (navigator.locks
    ? navigator.locks.request("cv-visita", countBrowser)
    : countBrowser()).catch(() => {});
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
