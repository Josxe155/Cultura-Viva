import { renderRegistry } from "/js/registro.js?v=cursos1";
import { watchPrivatePanel } from "/js/panel-privado.js?v=cursos1";

const registry = document.querySelector("#registry");
watchPrivatePanel(
  (active) => renderRegistry(registry, active),
  () => registry.replaceChildren(),
);
