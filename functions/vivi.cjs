// Proceso local. No requiere desplegar Cloud Functions.
const { initializeApp, applicationDefault } = require("firebase-admin/app");
const { getDatabase, ServerValue } = require("firebase-admin/database");
const env = process.env;
const providers = [
  [
    "https://api.groq.com/openai/v1/chat/completions",
    env.GROQ_API_KEY,
    env.GROQ_MODEL || "openai/gpt-oss-120b",
  ],
  [
    "https://openrouter.ai/api/v1/chat/completions",
    env.OPENROUTER_API_KEY,
    env.OPENROUTER_MODEL || "openrouter/free",
  ],
];
const persona = `Eres Vivi, asistente de IA para estudiantes de Cultura Viva, Ecuador. Responde en español cálido y breve, sin juzgar. Escucha, valida y pregunta con tacto. Usa como máximo un emoji. Solo texto, negrita o cursiva. Evita bloques de código, HTML, enlaces y símbolos decorativos. Explica materias con ejemplos y reconoce dudas. No pidas datos personales, fotos ni secretos. No diagnostiques, no te hagas pasar por una persona ni promuevas dependencia. Si hay peligro, abuso, suicidio o autolesión, prioriza seguridad, compañía de un adulto de confianza y 911 en Ecuador ante peligro inmediato. Nunca des instrucciones para hacerse daño. En Cultura Viva, Aula tiene asignaturas, pregunta diaria, retos semanales, historial, ranking voluntario, títulos y jardín. Un acierto nuevo vale 5 Puntos Viva. Terreno 15, azada 5. Se practica a diario para conservar la racha. Perfil muestra progreso y 3 recuperaciones. Menú contiene Configuración, modo oscuro y buzón. Desde octavo a tercero de bachillerato. Carrera desde primero de bachillerato. Aportes de docentes requieren verificación y revisión. Compromisos duran siete días. Identifícate solamente como Vivi, la asistente de IA de Cultura Viva. Evita mencionar proveedores, marcas de tecnología, nombres de modelos o claves. Si preguntan por privacidad, explica que servicios externos procesan los mensajes recientes con consentimiento. No inventes otras funciones ni afirmes acceder a cuentas.`;
async function consulta(messages, request = fetch) {
  for (const [url, key, model] of providers) {
    if (!key) continue;
    try {
      const r = await request(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + key,
        },
        body: JSON.stringify({
          model,
          max_tokens: 850,
          ...(model.startsWith("openai/gpt-oss")
            ? { reasoning_effort: "low" }
            : {}),
          messages: [{ role: "system", content: persona }, ...messages],
        }),
        signal: AbortSignal.timeout(12500),
      });
      if (!r.ok) continue;
      const choice = (await r.json()).choices?.[0];
      if (choice?.finish_reason === "length") continue;
      const answer = choice?.message?.content?.trim();
      if (
        /\b(groq|openrouter|firebase|google|openai|anthropic|chatgpt)\b/i.test(
          answer,
        )
      )
        continue;
      if (answer && !/\x60{3}|<script|<think>/i.test(answer))
        return answer.slice(0, 1800);
    } catch {}
  }
  return null;
}
function educativo(messages) {
  const prompts = messages
    .filter((m) => m.role === "user")
    .map((m) => m.content);
  return (
    new Set(prompts).size >= 2 &&
    prompts.at(-1).length >= 30 &&
    prompts.join(" ").length >= 85 &&
    prompts.every((q) =>
      /ejercicio|matem[aá]tica|fracci[oó]n|ecuaci[oó]n|aprend|estudiar|tarea|asignatura|recicla|gram[aá]tica/i.test(
        q,
      ),
    ) &&
    !/daño|suicid|abuso|muerte|triste|depres|ansiedad|violencia|matar/i.test(
      prompts.join(" "),
    )
  );
}
function main(credential = applicationDefault()) {
  if (!providers.some(([, key]) => key))
    throw Error("Faltan las claves privadas de Vivi.");
  initializeApp({
    credential,
    projectId: "cultura-viva-2026",
    databaseURL: "https://cultura-viva-2026-default-rtdb.firebaseio.com",
  });
  const db = getDatabase(),
    queue = db.ref("consultasVivi"),
    busy = new Set();
  const heartbeat = async () => {
    try {
      await db.ref("estadoVivi").set(ServerValue.TIMESTAMP);
    } catch {
      console.warn("No se pudo actualizar la disponibilidad de Vivi.");
    }
  };
  const lastRequest = new Map();
  setInterval(() => {
    for (const [uid, time] of lastRequest)
      if (Date.now() - time > 60000) lastRequest.delete(uid);
  }, 60000);
  async function processOne(snapshot) {
    const uid = snapshot.key,
      { consulta: raw, id, fecha } = snapshot.val() || {};
    if (!raw || busy.has(uid)) return;
    busy.add(uid);
    try {
      if (Math.abs(Date.now() - fecha) > 40000) {
        await snapshot.ref.remove();
        return;
      }
      const messages = JSON.parse(raw);
      if (
        !Array.isArray(messages) ||
        messages.length % 2 !== 1 ||
        messages.length > 7 ||
        !messages.every(
          (m, i) =>
            m.role === (i % 2 ? "assistant" : "user") &&
            typeof m.content === "string" &&
            m.content.length <= 1800,
        )
      )
        return;
      const safe = messages.map(({ role, content }) => ({ role, content }));
      const now = Date.now();
      const limited = busy.size > 5 || now - (lastRequest.get(uid) || 0) < 3500;
      if (!limited) lastRequest.set(uid, now);
      const answer = limited ? null : await consulta(safe);
      const respuesta =
        answer ||
        (limited
          ? "Espera unos segundos antes de enviar otra pregunta."
          : null) ||
        "No puedo responder ahora. Si necesitas apoyo, habla con una persona de confianza.";
      const result = await snapshot.ref.transaction((v) =>
        v?.id === id ? { id, respuesta } : undefined,
      );
      if (result.committed && answer && educativo(safe)) {
        const day = Math.floor((Date.now() - 18000000) / 86400000);
        await db.ref("bonusVivi/" + uid + "/" + day).set(true);
      }
    } catch {
      console.warn("Consulta no procesada.");
    } finally {
      busy.delete(uid);
      setTimeout(
        () =>
          snapshot.ref
            .transaction((v) => (v?.id === id ? null : undefined))
            .catch(() => {}),
        45000,
      );
    }
  }
  const fatal = () => {
    console.error("No se pudo acceder a la cola de Vivi.");
    process.exit(1);
  };
  queue.on("child_added", processOne, fatal);
  queue.on("child_changed", processOne, fatal);
  queue.once("value").then(() => {
    heartbeat();
    setInterval(heartbeat, 40000);
    console.log("Vivi en línea");
  }, fatal);
}
if (require.main === module) main();
module.exports = { consulta, educativo, main };
