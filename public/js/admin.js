import { renderRegistry } from "/js/registro.js?v=perfil-foto1";
import { watchPrivatePanel } from "/js/panel-privado.js?v=perfil-foto1";

const registry = document.querySelector("#registry");
watchPrivatePanel(
  (active) => renderRegistry(registry, active),
  () => registry.replaceChildren(),
);
