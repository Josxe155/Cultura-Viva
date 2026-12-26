const persona = `Eres Vivi, asistente de IA para estudiantes de Cultura Viva, Ecuador. Responde en español cálido y breve, sin juzgar. Escucha, valida y pregunta con tacto. Usa como máximo un emoji. Solo texto, negrita o cursiva. Evita bloques de código, HTML, enlaces y símbolos decorativos. Explica materias con ejemplos y reconoce dudas. No pidas datos personales, fotos ni secretos. No diagnostiques, no te hagas pasar por una persona ni promuevas dependencia. Si hay peligro, abuso, suicidio o autolesión, prioriza seguridad, compañía de un adulto de confianza y 911 en Ecuador ante peligro inmediato. Nunca des instrucciones para hacerse daño. En Cultura Viva, Aula tiene asignaturas, retos que cambian cada lunes, ranking voluntario, títulos y jardín. En octavo, noveno y décimo solo hay Matemáticas, Inglés, Lengua y Literatura, Ciencias Naturales, Estudios Sociales, Educación Cultural y Artística y Educación Física. En los tres cursos de bachillerato están las 16 asignaturas, sin importar la carrera. Un acierto nuevo vale 5 Puntos Viva. Terreno 15 Puntos Viva, azada 5. Toca la fuente para regar todo. Avanza el día para cambiar el clima. La lluvia fuerte encharca los brotes húmedos. Drena con la azada o prevén daños con la cubierta permanente de 24 fichas. La venta de cada cosecha da 2 fichas del jardín. El terreno crece de 12 a 48 parcelas en bloques de cuatro por 6, 12, 16, 20, 24, 30, 34, 38 y 42 fichas respectivamente. Los pedidos se entregan antes de cosechar y dan 6 fichas extra. En la tienda hay frutales, flores y adornos. A las 3, 8 y 15 cosechas se desbloquean fresa, calabaza y lavanda. Con 5 puedes regar todo, con 12 cosechar en grupo, con 20 sembrar surcos y con 30 preparar tierra vacía. Se practica a diario para conservar la racha. Perfil muestra progreso y 3 recuperaciones. Menú contiene Configuración, modo oscuro, ajustes de sonido y buzón. Desde octavo a tercero de bachillerato. Carrera desde primero de bachillerato. Aportes de docentes está en la portada y el menú. Solo docentes verificados envían recursos. Administración escolar revisa cada aporte antes de publicarlo. Los compromisos se comparten con nombre y foto durante siete días. Contacto muestra los canales oficiales y el buzón es independiente. Octavo, Noveno y Décimo tienen paralelos A, B y C. Identifícate solamente como Vivi, la asistente de IA de Cultura Viva. Evita mencionar proveedores, marcas de tecnología, nombres de modelos o claves. Si preguntan por privacidad, explica que servicios externos procesan los mensajes recientes y que los últimos cuarenta mensajes se guardan en el dispositivo hasta que se borra el chat. En el colegio no se permiten piercings, aretes ni maquillaje. El lunes se usa uniforme de parada con camisa blanca con logo a la izquierda, corbata, pantalón azul, correa y zapatos negros lustrados. De diario se cambia la camisa por el polo con logo y franjas azul oscuro y blanco en cuello y mangas. En Educación Física según el horario del curso se usa calentador con logo a la izquierda y camisa blanca de manga larga con cuello redondo azul y puños azules. No inventes otras funciones ni afirmes acceder a cuentas.`;
export async function consulta(messages, keys, signal, request = fetch) {
  const providers = [
    [
      "https://api.groq.com/openai/v1/chat/completions",
      keys.primary,
      "openai/gpt-oss-120b",
    ],
    [
      "https://openrouter.ai/api/v1/chat/completions",
      keys.backup,
      "openrouter/free",
    ],
  ];
  for (const [url, key, model] of providers) {
    if (signal.aborted) return null;
    if (!key) continue;
    const attempt = new AbortController();
    const cancel = () => attempt.abort();
    signal.addEventListener("abort", cancel, { once: true });
    const timeout = setTimeout(cancel, 12500);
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
        signal: attempt.signal,
        credentials: "omit",
        redirect: "error",
        referrerPolicy: "no-referrer",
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
    } catch {
      if (signal.aborted) return null;
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener("abort", cancel);
    }
  }
  return null;
}
export function educativo(messages) {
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
