// Keep exercise IDs and correct answers stable once published.
// Format: [id, prompt, correct answer, alternatives or input type, explanation].
export const subjects = [
  ["matematicas", "Matemáticas", "∑", "#265ac3", [
    ["mat-fraccion", "¿Cuánto es ¾ + ¼?", "1", ["½", "¾", "2"], "Un cuarto más tres cuartos son cuatro cuartos, que forman una unidad."],
    ["mat-descuento", "Una mochila cuesta $40 y tiene 25 % de descuento. ¿Cuánto pagas?", "30", "number", "El descuento es $10. Resta $10 a $40."],
    ["mat-ecuacion", "Resuelve 3x + 5 = 20. ¿Cuánto vale x?", "5", "number", "Resta 5 a ambos lados y divide 15 entre 3."],
    ["mat-area", "¿Cuál es el área en cm² de un triángulo de 12 cm de base y 5 cm de altura?", "30", "number", "Multiplica base por altura y divide entre dos."],
  ]],
  ["ingles", "Inglés", "Aa", "#995124", [
    ["eng-age", "¿Cómo se dice «Tengo 15 años»?", "I’m 15 years old.", ["I have 15 years.", "I live 15 years.", "I’m 15 year."], "Para decir tu edad se usa «I am» o «I’m», seguido del número y «years old»."],
    ["eng-city", "Completa «I live ___ Quito.»", "in", ["on", "at", "of"], "Usamos «in» con ciudades y países."],
    ["eng-intro", "Ordena las partes para armar una presentación.", "Hola|Me llamo|Edad|Ciudad", [
      ["Edad", "I’m 15 years old."], ["Ciudad", "I live in Quito."], ["Hola", "Hello!"], ["Me llamo", "My name is Alex."],
    ], "Primero saluda. Luego di tu nombre, tu edad y dónde vives. Lee el ejemplo en voz alta: «Hello! My name is Alex. I’m 15 years old. I live in Quito.»"],
    ["eng-hobby", "Elige la frase que significa «Me gusta leer» para cerrar tu presentación.", "I like reading.", ["I am reading.", "I read yesterday.", "I can read."], "La estructura «I like» + verbo terminado en «-ing» sirve para contar lo que te gusta."],
  ]],
  ["lengua", "Lengua y Literatura", "¶", "#823e68", [
    ["len-sujeto", "Identifica el sujeto de «Las estudiantes prepararon una exposición».", "Las estudiantes", ["Prepararon", "Una exposición", "Prepararon una exposición"], "El sujeto indica quién realiza la acción."],
    ["len-tildes", "¿Cuál es una palabra esdrújula?", "Música", ["Papel", "Árbol", "Reloj"], "La sílaba tónica está en la antepenúltima posición: MÚ-si-ca."],
    ["len-metafora", "¿Qué recurso aparece en «Tus ojos son dos luceros»?", "Metáfora", ["Onomatopeya", "Hipérbole", "Aliteración"], "Se identifica una cosa con otra por una semejanza, sin usar «como»."],
    ["len-conector", "Elige el conector de contraste: «Quería correr. ___, empezó a llover».", "Sin embargo", ["Por eso", "Además", "Entonces"], "«Sin embargo» introduce una idea que contrasta con la anterior."],
  ]],
  ["naturales", "Ciencias Naturales", "✿", "#28744e", [
    ["nat-plantas", "¿Qué proceso permite a las plantas producir azúcares usando la luz?", "Fotosíntesis", ["Evaporación", "Digestión", "Germinación"], "En la fotosíntesis las plantas aprovechan la luz, el agua y el dióxido de carbono."],
    ["nat-ciclo", "¿En qué proceso el vapor de agua se convierte en gotas?", "Condensación", ["Evaporación", "Fusión", "Infiltración"], "El vapor se enfría y pasa de gas a líquido."],
    ["nat-alimento", "¿Cuál es un productor en una pradera?", "Pasto", ["Conejo", "Zorro", "Águila"], "Los productores fabrican su alimento. El pasto usa la energía solar."],
  ]],
  ["sociales", "Estudios Sociales", "⌂", "#916025", [
    ["soc-fuente", "¿Cuál es una fuente primaria para estudiar la vida de una persona?", "Su diario personal", ["Una reseña actual", "Un libro escolar", "Un resumen posterior"], "Un diario recoge directamente el testimonio de la persona."],
    ["soc-crono", "Ordena del periodo más antiguo al más reciente.", "P|C|R", [["R", "Época republicana"], ["P", "Época precolombina"], ["C", "Época colonial"]], "Las sociedades precolombinas anteceden al periodo colonial y a la república."],
    ["soc-municipio", "¿Qué institución se encarga del gobierno de un cantón ecuatoriano?", "El municipio", ["Una universidad", "El Banco Central", "Una embajada"], "El municipio es el gobierno autónomo descentralizado cantonal."],
  ]],
  ["historia", "Historia", "◷", "#945636", [
    ["his-ecuador", "¿En qué año se constituyó Ecuador como república?", "1830", "number", "En 1830 Ecuador se separó de la Gran Colombia y se constituyó como república."],
    ["his-siglo", "¿A qué siglo pertenece el año 1492?", "XV", ["XIV", "XVI", "XVII"], "Los años 1401 a 1500 corresponden al siglo XV."],
    ["his-contraste", "Dos testimonios describen un hecho de forma distinta. ¿Qué conviene hacer?", "Comparar su contexto y otras fuentes", ["Escoger el más corto", "Ignorar ambos siempre", "Elegir el primero"], "Contrastar fuentes ayuda a entender sus perspectivas y límites."],
  ]],
  ["geografia", "Geografía", "⊕", "#007776", [
    ["geo-region", "¿En qué región natural de Ecuador está Quito?", "Sierra", ["Costa", "Amazonía", "Insular"], "Quito está en la región andina o Sierra."],
    ["geo-escala", "En un mapa, 1 cm representa 2 km. ¿Cuántos km son 4 cm?", "8", "number", "Multiplica 4 por 2."],
    ["geo-paralelo", "¿Cuál es la latitud de la línea ecuatorial?", "0°", ["90° N", "180°", "23,5° S"], "El ecuador divide la Tierra en los hemisferios norte y sur."],
  ]],
  ["biologia", "Biología", "✣", "#467631", [
    ["bio-celula", "¿Qué estructura regula el paso de sustancias entre la célula y su entorno?", "Membrana plasmática", ["Núcleo", "Ribosoma", "Mitocondria"], "La membrana delimita la célula y regula el intercambio."],
    ["bio-adn", "¿Qué molécula contiene la información hereditaria en las células?", "ADN", ["Agua", "Glucosa", "Oxígeno"], "La secuencia del ADN almacena información genética."],
    ["bio-poliniza", "¿Qué transporta una abeja entre flores durante la polinización?", "Polen", ["Raíces", "Semillas maduras", "Hojas"], "El polen transporta células relacionadas con la reproducción de las plantas."],
  ]],
  ["quimica", "Química", "⚗", "#6e51a0", [
    ["qui-agua", "¿Cuántos átomos de hidrógeno hay en una molécula de H₂O?", "2", "number", "El subíndice ₂ indica dos átomos de hidrógeno."],
    ["qui-mezcla", "¿Cuál es una mezcla homogénea?", "Agua con sal disuelta", ["Agua y aceite", "Arena con piedras", "Ensalada"], "La sal se distribuye uniformemente en el agua."],
    ["qui-fisico", "¿Cuál es un cambio físico?", "Derretir hielo", ["Oxidar hierro", "Quemar papel", "Fermentar jugo"], "El agua cambia de estado, pero sigue siendo H₂O."],
  ]],
  ["fisica", "Física", "⚡", "#886016", [
    ["fis-rapidez", "Recorres 100 metros en 20 segundos. ¿Cuál es tu rapidez media en m/s?", "5", "number", "Divide la distancia recorrida para el tiempo transcurrido."],
    ["fis-fuerza", "¿Qué unidad del Sistema Internacional se utiliza para medir una fuerza?", "Newton", ["Joule", "Vatio", "Pascal"], "El newton (N) es la unidad de fuerza."],
    ["fis-energia", "¿Qué energía tiene una pelota por estar en movimiento?", "Cinética", ["Química", "Elástica", "Nuclear"], "La energía cinética depende de la masa y de la rapidez."],
  ]],
  ["arte", "Educación Cultural y Artística", "✦", "#a04458", [
    ["art-color", "Según el modelo tradicional de pintura, ¿qué se obtiene al mezclar azul y amarillo?", "Verde", ["Violeta", "Naranja", "Rojo"], "En el modelo tradicional de pigmentos, azul y amarillo forman verde."],
    ["art-pulso", "¿Cómo se llama el latido regular que sirve de referencia en la música?", "Pulso", ["Timbre", "Silencio", "Melodía"], "El pulso organiza la música como una sucesión de tiempos regulares."],
    ["art-paisaje", "¿Qué describe una obra cuyo tema principal es un entorno natural?", "Paisaje", ["Retrato", "Autorretrato", "Naturaleza muerta"], "El paisaje representa un espacio natural o urbano."],
  ]],
  ["fisica-ed", "Educación Física", "↟", "#9a4f27", [
    ["edf-calienta", "¿Qué conviene hacer antes de una actividad intensa?", "Calentar de forma progresiva", ["Empezar a máxima velocidad", "Evitar tomar agua todo el día", "Forzar al máximo un estiramiento"], "El calentamiento prepara el cuerpo aumentando la intensidad gradualmente."],
    ["edf-equipo", "¿Qué acción muestra juego limpio?", "Reconocer una falta propia", ["Ocultar la falta", "Intimidar al rival", "Cambiar las reglas sin avisar"], "El juego limpio incluye honestidad y respeto."],
    ["edf-cualidad", "¿Qué capacidad te permite sostener un esfuerzo durante más tiempo?", "Resistencia", ["Equilibrio", "Flexibilidad", "Velocidad de reacción"], "La resistencia ayuda a mantener esfuerzos prolongados."],
  ]],
  ["tecnologia", "Tecnología e Informática", "⌘", "#34659a", [
    ["tec-algoritmo", "¿Qué es un algoritmo?", "Una secuencia de pasos para resolver una tarea", ["Una pieza de una computadora", "Un tipo de pantalla", "Una cuenta de usuario"], "Un algoritmo especifica los pasos para llegar a un resultado."],
    ["tec-datos", "¿Qué fórmula suma A1 y A2 en una hoja de cálculo?", "=A1+A2", ["A1-A2", "=A1/A2", "A1:A2"], "El signo igual inicia la fórmula y el signo más suma las celdas."],
    ["tec-fuentes", "Antes de compartir una noticia, ¿qué conviene revisar?", "La fuente, la fecha y otras publicaciones fiables", ["Solo la imagen", "Cuántos emojis tiene", "Si aparece en mayúsculas"], "Verificar fuentes y contexto ayuda a evitar desinformación."],
  ]],
  ["ciudadania", "Educación para la Ciudadanía", "⚖", "#44715e", [
    ["ciu-dialogo", "Dos grupos quieren usar el mismo patio. ¿Qué favorece un acuerdo justo?", "Escuchar a ambos y acordar turnos", ["Excluir a un grupo", "Dejar que decida el más fuerte", "Ignorar el conflicto"], "Escuchar y acordar una solución permite compartir el espacio."],
    ["ciu-servicio", "¿Cuál es un ejemplo de participación estudiantil?", "Proponer mejoras al consejo estudiantil", ["Dañar espacios comunes", "Impedir que otros opinen", "Decidir por todos sin consultar"], "Participar es aportar y escuchar dentro de la comunidad."],
    ["ciu-derecho", "¿Cuál es un derecho de niñas, niños y adolescentes?", "Acceder a la educación", ["Ser obligados a abandonar la escuela", "Ser discriminados", "Carecer de protección"], "La educación es un derecho reconocido para todas las personas."],
  ]],
  ["filosofia", "Filosofía", "◈", "#72558b", [
    ["fil-premisa", "En un argumento, ¿qué es una premisa?", "Una razón que apoya una conclusión", ["Una conclusión sin razones", "El nombre de una persona", "Una duda sin relación con el tema"], "Las premisas son las razones que se ofrecen para sostener una conclusión."],
    ["fil-etica", "¿Qué pregunta pertenece a la ética?", "¿Qué deberíamos hacer cuando dos deberes entran en conflicto?", ["¿Qué distancia hay a la Luna?", "¿Cuánto pesa esta mochila?", "¿Dónde está la biblioteca?"], "La ética estudia cómo debemos actuar y justificar nuestras decisiones."],
    ["fil-ejemplo", "«Todos los pájaros vuelan». ¿Qué ejemplo cuestiona esa afirmación?", "Un pingüino", ["Una golondrina", "Un águila", "Un colibrí"], "Un contraejemplo muestra que una afirmación universal puede ser falsa."],
  ]],
  ["emprendimiento", "Emprendimiento y Gestión", "↑", "#2a7660", [
    ["emp-costos", "Vendes un cuaderno por $5 y producirlo cuesta $3. ¿Cuál es la ganancia por unidad en dólares?", "2", "number", "Resta el costo de producción al precio de venta."],
    ["emp-plan", "¿Qué registra un presupuesto?", "Ingresos y gastos previstos", ["Solo los colores del producto", "Los gastos que no importan", "Únicamente el nombre del negocio"], "El presupuesto anticipa cuánto dinero entrará y cuánto se necesitará."],
    ["emp-cliente", "Antes de fabricar muchas unidades, ¿cómo puedes probar tu idea?", "Mostrar un prototipo y pedir opiniones", ["Ignorar a los clientes", "Aumentar el precio sin preguntar", "Fabricar todo de inmediato"], "Una prueba temprana permite mejorar la propuesta antes de gastar más."],
  ]],
];

export const titles = [
  { name: "Aprendiz", cost: 0, color: "#26704c", shape: "M12 20c0-8 4-12 9-13 0 6-4 10-9 10m0 3c0-8-4-12-9-13 0 6 4 10 9 10" },
  { name: "Explorador", cost: 15, color: "#2569a6", shape: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4 6-2 6-6 2 2-6Z" },
  { name: "Estratega", cost: 25, color: "#7650ad", shape: "M4 4h16v16H4zM4 12h16M12 4v16M4 4l16 16" },
  { name: "Guardián del Saber", cost: 40, color: "#9e4e25", shape: "M12 2 3 6v6c0 5 5 9 9 10 4-1 9-5 9-10V6Zm0 5v10m-5-5h10" },
  { name: "Estrella de Cultura Viva", cost: 55, color: "#a36a07", shape: "m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" },
  { name: "Leyenda de Cultura Viva", cost: 75, color: "#98457e", shape: "M3 7l5 4 4-7 4 7 5-4-2 12H5Zm2 12h14" },
];

export const creditsPerExercise = 5;

export const titleBadge = (rank) => {
  const title = titles[rank];
  return `<span class="aula-badge ${rank >= 4 ? "aula-shine" : ""}" style="--badge:${title.color}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${title.shape}"/></svg>${title.name}</span>`;
};
