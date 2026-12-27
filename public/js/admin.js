import { visitReady } from "./medicion.js";
import { moderation } from "./aportes.js?v=aportes1";
import { renderRegistry } from "/js/registro.js?v=cursos1";
import { watchPrivatePanel } from "/js/panel-privado.js?v=cursos1";
import { db } from "/js/firebase-client.js?v=menu-editor1";
import { makeIcon } from "/js/icons.js?v=menu-editor1";
import {
  collection,
  getCountFromServer,
  query,
  where,
  getDocs,
  orderBy,
  limit,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const registry = document.querySelector("#registry");
const totals = document.querySelector("#accountTotals");
const status = document.querySelector("#summaryStatus");
const resources = document.querySelector("#pendingResources");
const refresh = document.querySelector("#refreshRegistry");
const form = document.querySelector("#registryFilters");
const number = new Intl.NumberFormat("es-EC");
const groups = [
  ["", "Cuentas registradas", "users"],
  ["estudiante", "Estudiantes", "aula"],
  ["docente", "Docentes", "teacher"],
  ["pendiente", "Solicitudes pendientes", "text-lines"],
];

const review = document.querySelector("#revision");
const queue = review.querySelector(".cv-review-list");
const decision = review.querySelector("[role=status]");
const social = document.querySelector("#social-admin");
const showChannels = document.querySelector("#openChannels");
const openReview = document.querySelector("#openReview");
const openInbox = document.querySelector("#openInbox");
const inbox = document.querySelector("#sugerenciasAdmin");
const socialBody = document.querySelector("#socialBody");
for (const [button, icon] of [
  [showChannels, "globe"],
  [openReview, "book-open"],
  [openInbox, "mail"],
])
  button.prepend(makeIcon(icon));
document.querySelector("#closeChannels").onclick = () => social.close();

function openPanel(active) {
  showChannels.onclick = async () => {
    social.showModal();
    if (
      socialBody.querySelector("form") ||
      socialBody.hasAttribute("aria-busy")
    )
      return;
    socialBody.setAttribute("aria-busy", "true");
    socialBody.textContent = "Cargando canales…";
    try {
      const { channelsView } = await import("./canales.js");
      if (active()) await channelsView(socialBody, true, active);
    } catch {
      if (active())
        socialBody.textContent =
          "No se pudieron cargar los canales. Vuelve a abrir la ventana.";
    } finally {
      if (active()) socialBody.removeAttribute("aria-busy");
    }
  };
  let version = 0;
  async function loadQueue(message = "") {
    if (!active()) return;
    if (message) void updateSummary();
    if (review.hidden) return;
    const ticket = ++version;
    const current = () => active() && !review.hidden && ticket === version;
    decision.textContent = message || "Consultando solicitudes y materiales…";
    try {
      await moderation(queue, current, loadQueue);
      if (current()) decision.textContent = message;
    } catch {
      if (current())
        decision.textContent =
          "No se pudo cargar la revisión. Pulsa Actualizar para reintentar.";
    }
  }
  let inboxVersion = 0;
  function expand(panel) {
    review.hidden = panel !== review;
    inbox.hidden = panel !== inbox;
    openReview.setAttribute("aria-expanded", String(!review.hidden));
    openInbox.setAttribute("aria-expanded", String(!inbox.hidden));
    version++;
    inboxVersion++;
    queue.replaceChildren();
    inbox.firstElementChild.replaceChildren();
    if (panel === review) void loadQueue();
    if (panel === inbox) void loadInbox();
  }
  openReview.onclick = () => expand(review.hidden ? review : null);
  openInbox.onclick = () => expand(inbox.hidden ? inbox : null);
  if (location.hash === "#revision") expand(review);
  async function loadInbox() {
    const ticket = ++inboxVersion;
    const box = inbox.firstElementChild;
    box.textContent = "Consultando…";
    try {
      const rows = await getDocs(
        query(collection(db, "buzon"), orderBy("fecha", "desc"), limit(50)),
      );
      if (!active() || ticket !== inboxVersion) return;
      box.textContent = rows.size
        ? "Últimas sugerencias"
        : "Todavía no hay sugerencias.";
      rows.forEach((row) => {
        const line = document.createElement("p");
        line.textContent = row.data().texto;
        box.append(line);
      });
    } catch {
      if (!active() || ticket !== inboxVersion) return;
      box.textContent = "No se pudo abrir el buzón.";
    }
  }
  let directoryVersion = 0;
  let summaryVersion = 0;
  let group = "";
  let email = "";
  const accounts = collection(db, "registroEscolar");
  const queries = [
    accounts,
    query(accounts, where("rol", "==", "estudiante")),
    query(accounts, where("rol", "==", "docente")),
    query(accounts, where("estado", "==", "pendiente")),
    query(
      collection(db, "aportesEducativos"),
      where("estado", "==", "pendiente"),
    ),
  ];
  queries.push(collection(db, "visitasUnicas"));
  const counts = groups.map(([key, title, icon]) => {
    const button = document.createElement("button");
    const label = document.createElement("span");
    label.textContent = title;
    const value = document.createElement("strong");
    value.textContent = "—";
    button.append(makeIcon(icon), value, label);
    button.onclick = () => {
      group = key;
      email = form.elements.email.value = "";
      directory();
      form.scrollIntoView({ block: "center" });
    };
    totals.append(button);
    return value;
  });

  const reviewButton = document.createElement("button");
  const reviewCount = document.createElement("strong");
  reviewButton.append(makeIcon("book-open"), reviewCount, "Aportes pendientes");
  reviewButton.onclick = () => {
    expand(review);
    review.scrollIntoView({ block: "center" });
    openReview.focus({ preventScroll: true });
  };
  const visitors = document.createElement("div");
  visitors.className = "cv-visitors";
  const visitorCount = document.createElement("strong");
  visitorCount.textContent = "—";
  visitors.append(
    makeIcon("globe"),
    visitorCount,
    "Visitantes únicos",
    document.createElement("small"),
  );
  visitors.lastChild.textContent = "Por navegador o dispositivo";
  totals.append(visitors, reviewButton);
  async function updateSummary() {
    const version = ++summaryVersion;
    refresh.disabled = true;
    status.textContent = "Actualizando recuentos…";
    // Let the first visit finish without delaying the panel when offline.
    await Promise.race([
      visitReady,
      new Promise((resolve) => setTimeout(resolve, 1200)),
    ]);
    if (!active() || version !== summaryVersion) return;
    const results = await Promise.allSettled(
      queries.map((source) => getCountFromServer(source)),
    );
    if (!active() || version !== summaryVersion) return;
    const targets = [...counts, resources, visitorCount];
    results.forEach((result, index) => {
      targets[index].textContent =
        result.status === "fulfilled"
          ? number.format(result.value.data().count)
          : "—";
    });
    reviewCount.textContent = resources.textContent;
    const time = new Date().toLocaleTimeString("es-EC", {
      hour: "2-digit",
      minute: "2-digit",
    });
    status.textContent = results.some((result) => result.status === "rejected")
      ? "Faltan algunos recuentos. Pulsa Actualizar para reintentar."
      : "Una cuenta por registro escolar · Actualizado a las " + time;
    refresh.disabled = false;
  }

  function directory() {
    const version = ++directoryVersion;
    for (const [index, [key]] of groups.entries()) {
      totals.children[index].setAttribute(
        "aria-pressed",
        String(group === key && !email),
      );
    }
    renderRegistry(registry, () => active() && version === directoryVersion, {
      group,
      email,
      onReview() {
        if (!active()) return;
        void updateSummary();
        if (group === "pendiente" || version !== directoryVersion) directory();
      },
    });
  }

  form.onsubmit = (event) => {
    event.preventDefault();
    group = "";
    email = form.elements.email.value.trim();
    directory();
  };
  form.onreset = () => {
    group = email = "";
    directory();
  };
  refresh.onclick = () => {
    if (!review.hidden) void loadQueue();
    if (!inbox.hidden) void loadInbox();
    directory();
    void updateSummary();
  };
  directory();
  void updateSummary();
}

watchPrivatePanel(openPanel, () => {
  showChannels.onclick = openReview.onclick = openInbox.onclick = null;
  social.close();
  socialBody.removeAttribute("aria-busy");
  socialBody.replaceChildren();
  review.hidden = inbox.hidden = true;
  openReview.setAttribute("aria-expanded", "false");
  openInbox.setAttribute("aria-expanded", "false");
  inbox.firstElementChild.replaceChildren();
  queue.replaceChildren();
  decision.textContent = "";
  form.onsubmit = form.onreset = refresh.onclick = null;
  form.reset();
  resources.textContent = status.textContent = "";
  totals.replaceChildren();
  registry.replaceChildren();
});
