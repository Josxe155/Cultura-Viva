import { renderRegistry } from "/js/registro.js?v=menu-editor1";
import { watchPrivatePanel } from "/js/panel-privado.js?v=menu-editor1";

const registry = document.querySelector("#registry");
watchPrivatePanel(
  (active) => renderRegistry(registry, active),
  () => registry.replaceChildren(),
);
