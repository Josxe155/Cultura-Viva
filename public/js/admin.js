import { badgeEditor } from "./distintivos.js";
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
const social=document.querySelector("#social-admin");
const ownBadge = document.querySelector("#myBadge");
function openPanel(active, user) {
  badgeEditor(ownBadge, user.uid, "Mi distintivo");
  social.ontoggle=async()=>{
    if (!social.open || !active() || social.lastElementChild.querySelector("form")) return;
    const {channelsView}=await import("./canales.js");
    if(active()) await channelsView(social.lastElementChild,true,active);
  };
  let version = 0;
  async function loadQueue(message = "") {
    if (!active()) return;
    if (message) void updateSummary();
    if (!review.open) return;
    const ticket = ++version;
    const current = () => active() && review.open && ticket === version;
    decision.textContent = message || "Consultando solicitudes y materiales…";
    try {
      await moderation(queue, current, loadQueue);
      if (current()) decision.textContent = message;
    } catch {
      if (current()) decision.textContent = "No se pudo cargar la revisión. Pulsa Actualizar para reintentar.";
    }
  }
  review.ontoggle = () => {
    if (review.open) void loadQueue();
    else { version++; queue.replaceChildren(); }
  };
  if (location.hash === "#revision") review.open = true;
  document.querySelector("#sugerenciasAdmin")?.remove();
  const inbox = document.createElement("details");
  inbox.id = "sugerenciasAdmin";
  inbox.innerHTML = "<summary>Buzón de sugerencias</summary><div></div>";
  registry.before(inbox);
  inbox.ontoggle = async () => {
    if (!inbox.open || !active()) return;
    const box = inbox.lastChild;
    box.textContent = "Consultando…";
    try {
      const rows = await getDocs(
        query(collection(db, "buzon"), orderBy("fecha", "desc"), limit(50)),
      );
      if (!active()) return;
      box.textContent = rows.size
        ? "Últimas sugerencias"
        : "Todavía no hay sugerencias.";
      rows.forEach((row) => {
        const line = document.createElement("p");
        line.textContent = row.data().texto;
        box.append(line);
      });
    } catch {
      box.textContent = "No se pudo abrir el buzón.";
    }
  };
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
      form.elements.group.value = key;
      form.elements.email.value = "";
      form.requestSubmit();
      form.scrollIntoView({ block: "center" });
    };
    totals.append(button);
    return value;
  });

  const reviewButton=document.createElement("button");
  const reviewCount=document.createElement("strong");
  reviewButton.append(makeIcon("book-open"),reviewCount,"Aportes pendientes");
  reviewButton.onclick=()=>{
    review.open=true;
    review.scrollIntoView({block:"center"});
    review.querySelector("summary").focus({preventScroll:true});
  };
  const visitors = document.createElement("div");
  visitors.className = "cv-visitors";
  const visitorCount = document.createElement("strong");
  visitorCount.textContent = "—";
  visitors.append(makeIcon("users"), visitorCount, "Visitantes únicos", document.createElement("small"));
  visitors.lastChild.textContent = "Por navegador";
  totals.append(visitors, reviewButton);
  async function updateSummary() {
    const version = ++summaryVersion;
    refresh.disabled = true;
    status.textContent = "Actualizando recuentos…";
    // Let the first visit finish without delaying the panel when offline.
    await Promise.race([visitReady, new Promise(resolve => setTimeout(resolve, 1200))]);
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
    reviewCount.textContent=resources.textContent;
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
    group = form.elements.group.value;
    email = form.elements.email.value.trim();
    directory();
  };
  form.elements.group.onchange = () => form.requestSubmit();
  form.onreset = () => {
    group = email = "";
    directory();
  };
  refresh.onclick = () => {
    if (review.open) void loadQueue();
    directory();
    void updateSummary();
  };
  directory();
  void updateSummary();
}

watchPrivatePanel(openPanel, () => {
  ownBadge.replaceChildren();
  social.ontoggle=null;
  social.open=false;
  social.lastElementChild.replaceChildren();
  review.ontoggle = null;
  review.open = false;
  queue.replaceChildren();
  decision.textContent = "";
  document.querySelector("#sugerenciasAdmin")?.remove();
  form.onsubmit =
    form.onreset =
    form.elements.group.onchange =
    refresh.onclick =
      null;
  form.reset();
  resources.textContent = status.textContent = "";
  totals.replaceChildren();
  registry.replaceChildren();
});
