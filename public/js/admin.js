import { renderRegistry } from "/js/registro.js?v=edicion1";
import { watchPrivatePanel } from "/js/panel-privado.js?v=edicion1";

const registry = document.querySelector("#registry");
watchPrivatePanel(
  (active) => renderRegistry(registry, active),
  () => registry.replaceChildren(),
);
