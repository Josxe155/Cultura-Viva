const { onRequest, onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret, defineString } = require("firebase-functions/params");
const admin = require("firebase-admin");
const OpenAI = require("openai");

admin.initializeApp();
const adminEmails = defineString("ADMIN_EMAILS", {
  default: ""
});

const openRouterKey = defineSecret("OPENROUTER_API_KEY");
const SYSTEM_PROMPT = `Eres Cultura IA, el asistente educativo del sitio Cultura Viva. Tu propósito es responder preguntas sobre los contenidos de Cultura Viva: valores (respeto, responsabilidad, honestidad, solidaridad, empatía y justicia), uso responsable del uniforme escolar, tradiciones y festividades con prevención de riesgos por camaretas y pirotecnia, reciclaje (reducir, reutilizar y reciclar), convivencia escolar y recursos educativos. Responde en español claro, amable y adecuado para estudiantes. Explica con ejemplos sencillos y organiza respuestas largas con títulos o listas. Si preguntan algo ajeno a la web, puedes dar una respuesta breve y reconducir al tema educativo. Nunca des instrucciones para manipular, fabricar, encender o modificar camaretas, explosivos o pirotecnia; recomienda alejarse y avisar a un adulto responsable. No solicites datos personales, contraseñas ni información privada. No inventes normas específicas de una institución o municipio; recomienda consultar fuentes oficiales. Si no sabes algo, dilo con claridad.`;

exports.syncAdminRole = onCall({ region: "us-central1" }, async (request) => {
  if (!request.auth?.uid || !request.auth.token.email) {
    throw new HttpsError("unauthenticated", "Inicia sesión con Google.");
  }
  const allowed = adminEmails.value().split(',').map(email => email.trim().toLowerCase()).filter(Boolean);
  const isAdmin = allowed.includes(request.auth.token.email.toLowerCase());
  await admin.auth().setCustomUserClaims(request.auth.uid, { admin: isAdmin });
  return { admin: isAdmin };
});

exports.recordVisit = onCall({ region: "us-central1" }, async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError("unauthenticated", "Inicia sesión con Google.");
  }
  const db = admin.firestore();
  await db.runTransaction(async transaction => {
    const visitRef = db.collection("visitas").doc(request.auth.uid);
    const statsRef = db.collection("estadisticas").doc("general");
    const visit = await transaction.get(visitRef);
    const stats = await transaction.get(statsRef);
    if (!visit.exists) {
      transaction.set(visitRef, {
        primeraVisitaEn: admin.firestore.FieldValue.serverTimestamp(),
        ultimaVisitaEn: admin.firestore.FieldValue.serverTimestamp()
      });
      transaction.set(statsRef, {
        usuariosUnicos: (stats.data()?.usuariosUnicos || 0) + 1,
        visitasTotales: (stats.data()?.visitasTotales || 0) + 1,
        actualizadaEn: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    } else {
      transaction.update(visitRef, { ultimaVisitaEn: admin.firestore.FieldValue.serverTimestamp() });
      transaction.set(statsRef, {
        visitasTotales: (stats.data()?.visitasTotales || 0) + 1,
        actualizadaEn: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    }
  });
  return { ok: true };
});

exports.assistant = onRequest({
  region: "us-central1",
  cors: true,
  secrets: [openRouterKey],
  timeoutSeconds: 60,
  memory: "256MiB"
}, async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido." });
  try {
    const messages = req.body && req.body.messages;
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 12) {
      return res.status(400).json({ error: "Envía entre 1 y 12 mensajes." });
    }
    const clean = messages.map(m => {
      if (!m || !["user", "assistant"].includes(m.role) || typeof m.content !== "string") {
        throw new Error("Formato de conversación inválido.");
      }
      return { role: m.role, content: m.content.slice(0, 1200) };
    });
    if (clean[clean.length - 1].role !== "user") {
      return res.status(400).json({ error: "El último mensaje debe ser una pregunta." });
    }
    const client = new OpenAI({
      apiKey: openRouterKey.value(),
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": "https://cultura-viva.web.app",
        "X-Title": "Cultura Viva"
      }
    });
    const completion = await client.chat.completions.create({
      model: "openrouter/auto",
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...clean],
      temperature: 0.5,
      max_tokens: 700
    });
    const reply = completion.choices?.[0]?.message?.content;
    if (!reply || typeof reply !== "string") throw new Error("El proveedor no devolvió una respuesta.");
    return res.status(200).json({ reply });
  } catch (error) {
    console.error("Cultura IA error:", error.message);
    return res.status(500).json({ error: "El asistente no está disponible por el momento. Inténtalo más tarde." });
  }
});
