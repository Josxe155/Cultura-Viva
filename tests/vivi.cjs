const assert = require("node:assert/strict");
(async () => {
  const { consulta, educativo } = await import("../public/js/vivi-ia.js");
  const messages = [
    {
      role: "user",
      content:
        "¿Me explicas un ejercicio de fracciones con denominadores distintos?",
    },
    { role: "assistant", content: "Comienza por un denominador común." },
    {
      role: "user",
      content: "¿Cómo sumo las fracciones un medio y un tercio?",
    },
  ];
  assert.equal(educativo(messages), true);
  assert.equal(educativo([{ role: "user", content: "Hola" }]), false);
  assert.equal(
    educativo([...messages, { role: "user", content: "Me siento triste." }]),
    false,
  );
  const calls = [];
  const result = await consulta(
    messages,
    { primary: "test", backup: "test" },
    new AbortController().signal,
    async (url) => {
      calls.push(new URL(url).hostname);
      return {
        ok: calls.length === 2,
        json: async () => ({
          choices: [{ message: { content: "Respuesta de prueba" } }],
        }),
      };
    },
  );
  assert.equal(result, "Respuesta de prueba");
  assert.deepEqual(calls, ["api.groq.com", "openrouter.ai"]);
  const cancel = new AbortController();
  let attempts = 0;
  const pending = consulta(
    messages,
    { primary: "test", backup: "test" },
    cancel.signal,
    (_, { signal }) => {
      attempts++;
      return new Promise((_, reject) => {
        signal.addEventListener("abort", () => reject(new Error("Cancelado")));
      });
    },
  );
  cancel.abort();
  assert.equal(await pending, null);
  assert.equal(attempts, 1);
})();
