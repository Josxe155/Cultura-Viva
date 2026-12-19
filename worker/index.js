const MAX_BODY_BYTES = 40000;
const MAX_CONTEXT_CHARS = 20000;
const MAX_MESSAGES = 12;
const MAX_MESSAGE_CHARS = 1200;

function response(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN;
    if (!allowedOrigin || origin !== allowedOrigin) {
      return response({ error: "Origen no permitido." }, 403, allowedOrigin || "null");
    }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: {
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    }});
    if (request.method !== "POST") return response({ error: "Método no permitido." }, 405, allowedOrigin);
    if (!env.OPENROUTER_API_KEY) return response({ error: "El asistente aún no está configurado." }, 503, allowedOrigin);

    try {
      const rawBody = await request.text();
      if (rawBody.length > MAX_BODY_BYTES) return response({ error: "La solicitud es demasiado grande." }, 413, allowedOrigin);
      const body = JSON.parse(rawBody);
      if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > MAX_MESSAGES) {
        return response({ error: "La conversación no tiene un formato válido." }, 400, allowedOrigin);
      }
      if (typeof body.context !== "string" || body.context.length > MAX_CONTEXT_CHARS) {
        return response({ error: "El contexto público excede el límite permitido." }, 400, allowedOrigin);
      }
      const messages = body.messages.map(message => {
        if (!message || !["user", "assistant"].includes(message.role) || typeof message.content !== "string" || message.content.length > MAX_MESSAGE_CHARS) {
          throw new Error("Mensaje inválido.");
        }
        return { role: message.role, content: message.content };
      });
      if (messages[messages.length - 1].role !== "user") return response({ error: "Envía primero una pregunta." }, 400, allowedOrigin);

      const system = `Eres el asistente educativo de Cultura Viva. Responde en español claro y amable, con lenguaje apropiado para estudiantes. Usa exclusivamente el CONTEXTO PÚBLICO incluido abajo: no afirmes que conoces información que no aparezca allí, no pidas ni reveles datos personales y no intentes acceder a Firebase, cuentas, credenciales o funciones de administración. Si no encuentras la respuesta en el contexto, dilo y recomienda consultar a una persona adulta o una fuente oficial. Para riesgos de fuegos artificiales, explica prevención y consecuencias, pero nunca des instrucciones para manipularlos.\n\nCONTEXTO PÚBLICO DEL SITIO:\n${body.context}`;
      const upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": allowedOrigin,
          "X-Title": "Cultura Viva"
        },
        body: JSON.stringify({
          model: env.OPENROUTER_MODEL || "openrouter/auto",
          messages: [{ role: "system", content: system }, ...messages],
          temperature: 0.4,
          max_tokens: 700
        }),
        signal: AbortSignal.timeout(25000)
      });
      if (!upstream.ok) {
        console.error("OpenRouter returned status", upstream.status);
        return response({ error: "El asistente no pudo responder ahora. Inténtalo más tarde." }, 502, allowedOrigin);
      }
      const result = await upstream.json();
      const reply = result.choices?.[0]?.message?.content;
      if (typeof reply !== "string" || !reply.trim()) return response({ error: "No se recibió una respuesta." }, 502, allowedOrigin);
      return response({ reply: reply.slice(0, 5000) }, 200, allowedOrigin);
    } catch (error) {
      console.error("Assistant proxy error", error.name || "Error");
      return response({ error: "No se pudo procesar la pregunta." }, 500, allowedOrigin);
    }
  }
};
