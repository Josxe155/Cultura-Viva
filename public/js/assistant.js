const summaries = {
  valores:
    "Los valores son principios que orientan nuestras decisiones y nos ayudan a construir relaciones respetuosas y comunidades solidarias. Incluyen respeto, responsabilidad y otras conductas que promueven el crecimiento personal y el cuidado del entorno.",
  uniforme:
    "El uniforme escolar funciona como símbolo de identidad y pertenencia a la comunidad educativa. Su uso adecuado, acompañado de respeto y responsabilidad, fortalece el sentido de pertenencia institucional.",
  festividades:
    "Las fiestas y tradiciones expresan la identidad de los pueblos, pero requieren responsabilidad para cuidar a personas, animales y el medio ambiente. Es fundamental evitar el uso de pirotecnias por los riesgos que representan.",
  reciclaje:
    "Reciclar es parte esencial del consumo responsable junto con reducir y reutilizar. Esta práctica permite recuperar materiales, reducir la contaminación y ahorrar energía en los procesos productivos.",
  convivencia:
    "Una convivencia escolar positiva se construye sobre respeto, escucha, inclusión y participación. Es esencial evitar burlas y discriminación, resolviendo conflictos mediante el diálogo y la búsqueda de acuerdos.",
  recursos:
    "Los recursos educativos facilitan poner en práctica lo aprendido mediante actividades de conversación y reflexión. Permiten transformar conocimientos en acciones concretas y positivas para el entorno.",
  invierno:
    "Durante el fenómeno de El Niño, las lluvias intensas y los deslizamientos representan riesgos significativos. Es vital evitar cruzar calles inundadas, mantenerse alejado de laderas inestables y seguir las indicaciones de las autoridades.",
  embarazo:
    "El autocuidado y la prevención del embarazo adolescente requieren información científica y profesional. Es fundamental respetar los límites y el consentimiento de cada persona, evitando presiones o consejos sin respaldo médico.",
  navidad:
    "Las celebraciones navideñas deben priorizar la seguridad, la salud y la convivencia familiar. Es recomendable usar decoraciones certificadas, controlar las alergias y preferir envolturas reutilizables para reducir residuos.",
  pirotecnia:
    "El uso de pirotecnia presenta riesgos graves de quemaduras, incendios y daño auditivo, especialmente en niños. Se debe evitar su manipulación para prevenir lesiones permanentes y daños a la salud animal y familiar.",
  areas:
    "El cuidado de los espacios compartidos, como aulas y patios, depende del respeto colectivo. Es importante usar las rutas de residuos adecuadas y evitar dañar la vegetación o la infraestructura del establecimiento.",
  compromiso:
    "El compromiso estudiantil implica asumir acciones concretas y realistas para contribuir al bienestar del aula, familia o comunidad. Mantener este compromiso fortalece la participación activa en la vida escolar.",
};
const topics = {
  pirotecnia: /pirotec|camareta|fuegos artificiales|petardo/,
  embarazo: /embarazo|consentimiento|autocuidado/,
  invierno: /invierno|lluvia|inundacion|deslizamiento|el nino/,
  uniforme: /uniforme|vestimenta/,
  navidad: /navid/,
  reciclaje: /recicl|reutiliz|reducir/,
  convivencia: /conviv|conflicto|acoso|bullying/,
  areas: /espacios compartidos|areas publicas|patio|parques/,
  compromiso: /compromiso/,
  recursos: /recursos|actividades educativas/,
  festividades: /festiv|fiesta|tradiciones/,
  valores: /valores|honestidad|respeto|solidaridad|responsabilidad/,
};
export function topicReply(question) {
  const topic = Object.keys(topics).find((key) => topics[key].test(question));
  return summaries[topic];
}

export function setupAssistant(panel) {
  const settings = document.createElement("details");
  settings.className = "cv-ai";
  settings.innerHTML =
    '<summary>Guía local · Activar IA gratuita</summary><label>Clave personal de OpenRouter<input type="password" autocomplete="off" spellcheck="false" placeholder="Solo durante esta página"></label><small>Al activar la IA, tus preguntas y contenido público se envían a OpenRouter y al proveedor del modelo gratuito. Evita datos personales.</small> <button type="button">Activar</button>';
  panel.querySelector(".chat-head").after(settings);
  const field = settings.querySelector("input"),
    summary = settings.querySelector("summary"),
    button = settings.querySelector("button");
  let key = "";
  function clear() {
    key = "";
    field.value = "";
    field.disabled = false;
    button.textContent = "Activar";
    summary.textContent = "Guía local · Activar IA gratuita";
  }
  window.addEventListener("pagehide", clear);
  button.onclick = () => {
    if (key) {
      clear();
      return;
    }
    if (!/^sk-or-v1-[a-zA-Z0-9_-]+$/.test(field.value.trim())) {
      summary.textContent = "Revisa la clave de OpenRouter";
      return;
    }
    key = field.value.trim();
    field.value = "";
    field.disabled = true;
    button.textContent = "Desactivar y olvidar clave";
    summary.textContent = "IA gratuita activa · OpenRouter";
    settings.open = false;
  };
  return async (question) => {
    if (!key) return null;
    try {
      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          redirect: "error",
          credentials: "omit",
          signal: AbortSignal.timeout(30000),
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + key,
          },
          body: JSON.stringify({
            model: "openrouter/free",
            max_tokens: 700,
            messages: [
              {
                role: "system",
                content:
                  "Eres el asistente educativo de Cultura Viva. Responde brevemente en español usando solo estos resúmenes públicos. Si falta información dilo. No solicites datos personales. Sobre pirotecnia solo ofrece prevención. " +
                  JSON.stringify(summaries),
              },
              { role: "user", content: question },
            ],
          }),
        },
      );
      if (!response.ok) throw Error();
      const reply = (
        await response.json()
      ).choices?.[0]?.message?.content?.trim();
      if (!reply) throw Error();
      if (key) summary.textContent = "IA gratuita activa · OpenRouter";
      return reply;
    } catch {
      if (key) summary.textContent = "IA sin respuesta · Usando guía local";
      return null;
    }
  };
}
