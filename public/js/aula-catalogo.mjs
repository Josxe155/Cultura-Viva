import { ampliar } from "./aula-ampliacion.mjs";
import { courseMath } from "./aula-cursos.mjs?v=cursos1";
import { schoolCourses } from "./cursos-escolares.mjs?v=cursos1";
import { courseChallenges } from "./aula-curso-retos.mjs?v=cursos1";
import { extraExercises } from "./aula-retos.mjs?v=rondas1";

// Keep exercise IDs and correct answers stable once published.
// Format: [id, prompt, correct answer, alternatives or input type, explanation, optional level].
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
  { name: "Explorador", cost: 5, color: "#2569a6", shape: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4 6-2 6-6 2 2-6Z" },
  { name: "Estratega", cost: 5, color: "#7650ad", shape: "M4 4h16v16H4zM4 12h16M12 4v16M4 4l16 16" },
  { name: "Guardián del Saber", cost: 10, color: "#9e4e25", shape: "M12 2 3 6v6c0 5 5 9 9 10 4-1 9-5 9-10V6Zm0 5v10m-5-5h10" },
  { name: "Estrella de Cultura Viva", cost: 10, color: "#875409", shape: "m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" },
  { name: "Leyenda de Cultura Viva", cost: 10, color: "#98457e", shape: "M3 7l5 4 4-7 4 7 5-4-2 12H5Zm2 12h14" },
  { name: "Cartógrafo", cost: 10, color: "#17688b", shape: "M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16" },
  { name: "Inventora", cost: 15, color: "#965316", shape: "M9 18h6m-5 3h4M8 15a7 7 0 1 1 8 0l-1 3H9z" },
  { name: "Mentor", cost: 15, color: "#226b58", shape: "M12 4l10 5-10 5L2 9zm-6 7v6c3 3 9 3 12 0v-6" },
  { name: "Horizonte", cost: 20, color: "#6f4893", shape: "M2 19h20M3 17l5-7 4 5 5-9 4 11M5 7h3" },
  { name: "Fénix", cost: 20, color: "#a1422d", shape: "M12 22C1 18 4 9 8 6c0 4 3 4 3 4-1-4 2-7 5-8-1 5 4 6 4 11 0 5-3 8-8 9Z" },
  { name: "Aurora", cost: 20, color: "#5548a4", shape: "M2 17c4-12 16-12 20 0M4 20c4-9 12-9 16 0M12 2v4" },
  { name: "Centinela", cost: 25, color: "#396784", shape: "M4 22V7l4 2 4-6 4 6 4-2v15zm4-4v4m8-4v4" },
  { name: "Constelación", cost: 25, color: "#882d75", shape: "M3 13l6-8 7 5 5 10-10-3zm0 0h.01m6-8h.01m7 5h.01m5 10h.01" },
  { name: "Espíritu solidario", cost: 35, color: "#126853", shape: "M3 20h18M4 18l8-14 8 14M9 12l3 3 3-3M2 8h4m12 0h4" },
  { name: "Prisma de valores", cost: 150, color: "#5b2497", shape: "M12 2l9 5v10l-9 5-9-5V7zm0 0v20M3 7l9 5 9-5M3 17l9-5 9 5" },
];

export const creditsPerExercise = 5;

export const titleBadge = (rank) => {
  const title = titles[rank];
  return `<span class="aula-badge ${rank === titles.length - 1 ? "aula-rgb" : rank >= 10 ? "aula-shine" : ""}" data-rank="${rank}" style="--badge:${title.color}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${title.shape}"/></svg>${title.name}</span>`;
};

const advanced = [
  [
    ["mat-proporcion", "Una receta para 4 personas usa 300 g de harina. ¿Cuántos gramos necesitas para 10 personas?", "750", "number", "Cada persona corresponde a 75 g. Multiplica por 10."],
    ["mat-interes", "Un artículo cuesta $80. Sube 25 % y luego baja 20 %. ¿Cuál es el precio final en dólares?", "80", "number", "Primero sube a $100. El 20 % de $100 es $20."],
    ["mat-sistema", "Compras tres cuadernos y un lápiz por $11. El lápiz cuesta $2 menos que un cuaderno. ¿Cuánto cuesta cada cuaderno?", "3.25", "number", "Si el cuaderno cuesta x, entonces 3x + (x − 2) = 11. Así, x = 3,25."],
    ["mat-media", "Tu promedio en cuatro pruebas es 8. Sacas 10 en la quinta. ¿Cuál es tu nuevo promedio?", "8.4", "number", "Suma 4 × 8 + 10 y divide entre 5."],
  ],
  [
    ["eng-routine", "Completa «My sister ___ to school by bus every day.»", "goes", ["go", "going", "gone"], "En presente simple, la tercera persona singular de «go» es «goes»."],
    ["eng-past", "Completa «Last year, I ___ in Loja, but now I live in Quito.»", "lived", ["live", "lives", "living"], "«Last year» marca un tiempo pasado. El pasado regular de «live» es «lived»."],
  ],
  [
    ["len-tesis", "¿Qué tesis puede defenderse con evidencias?", "La biblioteca debería ampliar su horario porque muchos alumnos estudian después de clase.", ["La biblioteca existe.", "Bibliotecas de Ecuador.", "¿Hay una biblioteca?"], "Una tesis toma una posición que se puede justificar con razones y datos."],
    ["len-hecho", "¿Cuál de estas afirmaciones puedes comprobar con un termómetro?", "La temperatura del aula es de 26 °C.", ["El aula es preciosa.", "El clima de hoy es el mejor.", "Esta actividad es muy fácil."], "Una medición permite comprobar la afirmación de forma directa."],
  ],
  [
    ["nat-experimento", "Quieres estudiar el efecto de la luz sobre una planta. ¿Qué condición debes mantener igual entre grupos?", "La cantidad de agua", ["La cantidad de luz", "La conclusión", "La ubicación respecto a la fuente de luz"], "Mantener igual el agua permite atribuir las diferencias a la luz con mayor confianza."],
    ["nat-ecosistema", "Si disminuyen mucho los polinizadores, ¿qué efecto es probable en las plantas que dependen de ellos?", "Menor producción de frutos y semillas", ["Aumento inmediato del agua", "Desaparición de todos los depredadores", "Mayor intensidad de la luz"], "Menos polinización significa menos oportunidades de fecundación."],
  ],
  [
    ["soc-demografia", "Llegan 45 personas a un cantón y salen 60. ¿Cuál es el saldo migratorio?", "-15", "number", "Saldo migratorio = llegadas − salidas."],
    ["soc-propuesta", "¿Qué evidencia ayuda más a decidir dónde hacen falta más buses?", "Conteos de pasajeros por ruta y hora", ["El color de los buses", "La opinión de una sola persona", "El nombre del cantón"], "Contar pasajeros permite comparar la demanda por lugar y horario."],
  ],
  [
    ["his-perspectiva", "¿Qué pregunta ayuda a evaluar el sesgo de un periódico antiguo?", "¿Quién lo publicó y para qué público?", ["¿Cuántas letras tiene?", "¿En qué tipo de estante estaba?", "¿Qué tamaño tiene la página?"], "La autoría, el público y el propósito ayudan a identificar la perspectiva de una fuente."],
    ["his-causalidad", "Dos acontecimientos ocurrieron en el mismo año. ¿Qué necesitas para sostener que uno causó el otro?", "Evidencia que relacione los hechos mediante un mecanismo", ["Únicamente la coincidencia de fechas", "Un título llamativo", "Una foto de otro país"], "La coincidencia temporal por sí sola es insuficiente para establecer causalidad."],
  ],
  [
    ["geo-densidad", "Una zona tiene 2 400 habitantes en 30 km². ¿Cuántos habitantes por km² tiene?", "80", "number", "Divide la población entre el área."],
    ["geo-riesgo", "¿Qué capas combinarías para ubicar barrios con riesgo de inundación?", "Zonas inundables y ubicación de viviendas", ["Nombres de ríos y colores de banderas", "Monumentos y su altura", "Límites de países y husos horarios"], "Superponer la amenaza con la población expuesta ayuda a estimar el riesgo."],
  ],
  [
    ["bio-osmosis", "Una célula se coloca en un medio con más solutos que su interior. ¿Hacia dónde tiende a moverse el agua?", "Hacia el medio exterior", ["Solo hacia el núcleo", "Siempre hacia la célula", "No se mueve en absoluto"], "El agua tiende a desplazarse hacia la región con mayor concentración de solutos a través de la membrana."],
    ["bio-diversidad", "¿Por qué la diversidad genética ayuda a una población ante cambios ambientales?", "Aumenta la posibilidad de que algunos individuos tengan características favorables", ["Hace que todos los individuos sean idénticos", "Elimina los cambios ambientales", "Garantiza que ningún individuo muera"], "La variación aporta distintas características que pueden ayudar en condiciones cambiantes."],
  ],
  [
    ["qui-balance", "En la ecuación 2H₂ + O₂ → 2H₂O, ¿cuántos átomos de oxígeno hay en los productos?", "2", "number", "Cada molécula de agua tiene un oxígeno y se forman dos moléculas."],
    ["qui-densidad", "Una muestra tiene masa de 42 g y volumen de 14 cm³. ¿Cuál es su densidad en g/cm³?", "3", "number", "La densidad es masa dividida para volumen."],
  ],
  [
    ["fis-acelera", "La velocidad pasa de 2 a 14 m/s en 4 s. ¿Cuál es la aceleración media en m/s²?", "3", "number", "Divide el cambio de velocidad (12 m/s) para 4 segundos."],
    ["fis-trabajo", "Aplicas 8 N en la dirección del desplazamiento durante 5 m. ¿Cuántos joules de trabajo realizas?", "40", "number", "Si fuerza y desplazamiento tienen la misma dirección, multiplica fuerza por distancia."],
  ],
  [
    ["art-perspectiva", "En una perspectiva de un punto de fuga, ¿hacia dónde convergen las líneas paralelas que se alejan de ti?", "Hacia el punto de fuga en el horizonte", ["Hacia cualquier borde de la hoja", "Hacia el centro de cada objeto", "Todas apuntan verticalmente"], "El punto de fuga representa cómo las paralelas que se alejan parecen encontrarse."],
    ["art-contraste", "¿Qué recurso visual mejora la legibilidad de un cartel?", "Texto oscuro sobre un fondo claro uniforme", ["Texto y fondo del mismo tono", "Muchos patrones detrás del texto", "Letras muy pequeñas"], "El contraste facilita distinguir las formas de las letras."],
  ],
  [
    ["edf-plan", "Si terminas agotado en el primer minuto de una carrera larga, ¿qué ajuste conviene probar?", "Empezar con un ritmo moderado y regular", ["Salir todavía más rápido", "Contener la respiración", "Eliminar el calentamiento"], "Regular el esfuerzo ayuda a mantenerlo durante más tiempo."],
    ["edf-inclusion", "¿Qué cambio incluye a alguien con movilidad reducida en una actividad grupal?", "Acordar adaptaciones que le permitan participar en el juego", ["Asignarle siempre el papel de espectador", "Dejar que juegue un minuto", "Excluir a todo el grupo"], "La inclusión adapta el entorno y las reglas a las necesidades de quienes participan."],
  ],
  [
    ["tec-condicion", "Una regla dice «si la nota es de 7 o más, aprueba». ¿Qué sucede con una nota de 7?", "Aprueba", ["Reprueba", "La regla no se aplica", "El resultado es aleatorio"], "«De 7 o más» incluye el valor 7."],
    ["tec-bucle", "Un algoritmo suma 3 a un contador cinco veces. Si inicia en 2, ¿cuánto queda?", "17", "number", "El contador termina en 2 + 5 × 3."],
  ],
  [
    ["ciu-inclusion", "La mayoría vota por una actividad que una parte del curso no puede realizar. ¿Qué decisión mejora el acuerdo?", "Revisar las barreras y buscar una opción accesible", ["Dar por cerrado el tema", "Obligar a todos a participar", "Quitar la voz a quienes discrepan"], "La participación democrática protege también a quienes quedan en minoría."],
    ["ciu-prueba", "¿Qué procedimiento mejora la transparencia de una elección del consejo estudiantil?", "Publicar las reglas, cuidar el voto secreto y comunicar el conteo", ["Cambiar las reglas tras votar", "Contar los votos sin registro", "Anunciar al ganador antes de votar"], "Reglas claras y un conteo verificable fortalecen la confianza."],
  ],
  [
    ["fil-inferencia", "Todas las personas del club leen. Ana pertenece al club. ¿Qué se deduce de esas premisas?", "Ana lee", ["Toda persona que lee pertenece al club", "Solo Ana lee", "Ana dirige el club"], "La regla general se aplica al caso particular de Ana."],
    ["fil-falacia", "Una persona rechaza una propuesta solo porque no le cae bien su autor. ¿Qué debería evaluar en su lugar?", "Las razones y evidencias de la propuesta", ["La edad del autor", "La popularidad del autor", "La ropa del autor"], "Un ataque personal no evalúa la validez de un argumento."],
  ],
  [
    ["emp-equilibrio", "Tus costos fijos son $40 y ganas $2 por cada unidad antes de pagar esos costos. ¿Cuántas unidades cubren los costos fijos?", "20", "number", "Divide los costos fijos para el margen de cada unidad."],
    ["emp-compara", "Dos proveedores cuestan lo mismo por unidad. ¿Qué conviene revisar antes de elegir?", "Plazos, calidad, fiabilidad y condiciones de compra", ["Solo el color de su logotipo", "El orden alfabético", "Qué proveedor tiene el nombre más largo"], "El precio unitario es solo una de las condiciones que afectan una compra."],
  ],
];
subjects.forEach(([id, , , , questions], index) => {
  questions.forEach((question, position) => {
    question[5] = Math.min(1, Math.floor(2 * position / questions.length));
  });
  const extension = advanced[index].map((question, position, group) => [
    ...question, position < group.length - 1 ? 1 : 2,
  ]);
  questions.push(...extension, ...extraExercises[id]);
  questions.push(...(id === "matematicas" ? courseMath : courseChallenges[id]));
  questions.push(...ampliar(questions[0][0].split("-")[0],schoolCourses));
});


const basicIds = new Set([
  "matematicas", "ingles", "lengua", "naturales", "sociales", "arte", "fisica-ed",
]);
const basicSubjects = subjects.filter(([id]) => basicIds.has(id));
const basicCourses = schoolCourses.filter(({ id }) => !id.endsWith("-bgu"));
const highSchool = schoolCourses.filter(({ id }) => id.endsWith("-bgu"));

export function subjectsForCourse(course) {
  if (basicCourses.some(({ id }) => id === course)) return basicSubjects;
  return highSchool.some(({ id }) => id === course) ? subjects : [];
}

export function questionsForCourse(subject, course) {
  if (!subjectsForCourse(course).includes(subject)) return [];
  const bank = courseBank(subject, course);
  if (basicIds.has(subject[0])) return bank;

  // Reutiliza como repaso las actividades de las materias trasladadas a
  // bachillerato. Conserva sus identificadores y evita acreditar duplicados.
  const year = highSchool.findIndex(({ id }) => id === course);
  const previous = basicCourses[year];
  if (!previous) return bank;
  const ids = new Set(bank.map(([id]) => id));
  return bank.concat(courseBank(subject, previous.id).filter(([id]) => !ids.has(id)));
}

// General-bank questions stay eligible for credit and are reused as supporting
// practice, with later courses starting further into the difficulty sequence.
function courseBank(subject, course) {
  const [id, , , , questions] = subject;
  const index = schoolCourses.findIndex(({ id }) => id === course);
  const own = questions.filter((item) => item[6] === course || item[6] === "taller");
  const shared = questions.filter((item) => !item[6]).sort((a, b) => a[5] - b[5]);
  if (id === "matematicas") return [...own, ...shared.filter((item) => item[5] === index)];
  const bankSize = 9;
  const start = Math.round(index * Math.max(0, shared.length - bankSize) / (schoolCourses.length - 1));
  return [...own, ...shared.slice(start, start + bankSize).map((item, offset) => [
    ...item.slice(0, 5), offset < 4 ? 0 : offset < 7 ? 1 : 2,
  ])];
}
