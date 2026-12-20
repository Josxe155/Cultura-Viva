import { schoolCourses } from "./cursos-escolares.mjs?v=cursos1";

// One contextual challenge per course and subject complements the common bank.
// Format: [prompt, answer, distractor, distractor, feedback].
const lessons = {
  ingles: [
    ["Completa «I ___ a student.»", "am", "is", "are", "Con «I», el verbo «to be» toma la forma «am»."],
    ["Completa «My friend ___ to school every morning.»", "walks", "walk", "walking", "En presente simple, la tercera persona singular suele añadir «-s»."],
    ["Completa «I ___ my homework before you called yesterday.»", "finished", "finish", "will finish", "«Yesterday» indica que la acción ya ocurrió."],
    ["Completa «I have studied English ___ 2022.»", "since", "for", "during", "«Since» introduce el momento en que empezó una acción que continúa."],
    ["¿Qué condicional recomienda cómo actuar ahora? «If I were you, I ___ a new plan.»", "would try", "will tried", "had try", "El segundo condicional usa «would» en el resultado hipotético."],
    ["Transforma al estilo indirecto. Ana dijo «I will finish tomorrow».", "Ana said she would finish the next day.", "Ana said she finishes yesterday.", "Ana said I will finish today.", "Al referir el mensaje posteriormente, «will» pasa a «would» y «tomorrow» a «the next day»."],
  ],
  lengua: [
    ["¿Cuál es el núcleo del sujeto en «Los árboles altos dan sombra»?", "árboles", "altos", "sombra", "El sustantivo «árboles» es la palabra principal del sujeto."],
    ["¿Qué conector señala una consecuencia?", "Por lo tanto", "Sin embargo", "Por ejemplo", "«Por lo tanto» presenta un resultado de lo expuesto antes."],
    ["En «la ciudad despertó con el canto de los pájaros», ¿qué recurso atribuye una acción humana a la ciudad?", "Personificación", "Enumeración", "Rima", "Personificar consiste en atribuir cualidades humanas a algo que no es humano."],
    ["Una columna defiende ampliar la biblioteca. ¿Qué evidencia respalda mejor esa postura?", "Registros de ocupación y encuestas a sus usuarios", "Un dibujo sin relación", "La opinión aislada de alguien que nunca la visitó", "La evidencia debe ser pertinente y permitir revisar cómo se obtuvo."],
    ["¿Qué diferencia a un contraargumento de una objeción superficial?", "Presenta razones que cuestionan la tesis", "Solo usa un tono de desacuerdo", "Repite las razones de la tesis", "Un contraargumento identifica un punto débil y explica por qué."],
    ["Dos crónicas describen el mismo hecho con tonos opuestos. ¿Cómo comparas su postura?", "Distingues hechos y valoraciones y analizas el lenguaje y las fuentes", "Cuentas palabras y decides por longitud", "Aceptas como hechos todos los adjetivos", "Separar hechos de valoraciones permite comparar el enfoque y su respaldo."],
  ],
  naturales: [
    ["¿Qué necesita una planta para fabricar su alimento?", "Luz, agua y dióxido de carbono", "Solo oxígeno", "Solo minerales", "La fotosíntesis usa energía luminosa, agua y dióxido de carbono."],
    ["¿Qué ocurre cuando el vapor de agua forma gotas en una ventana fría?", "Condensación", "Evaporación", "Fusión", "Al enfriarse, el vapor puede pasar a líquido."],
    ["Si desaparecen muchos insectos de un bosque, ¿qué efecto podría observarse primero en los animales insectívoros?", "Menor disponibilidad de alimento", "Más alimento inmediatamente", "Eliminación de toda competencia", "Una disminución de presas afecta a sus consumidores."],
    ["¿Qué comparación permite evaluar si separar residuos reduce lo que llega al relleno sanitario?", "Peso antes y después en periodos semejantes", "Tamaño de una sola papelera", "Colores de las bolsas", "Registrar el peso en tiempos comparables permite estimar el cambio."],
    ["¿Qué variable debes controlar al comparar dos formas de riego en plantas iguales?", "La luz, el sustrato y el tipo de planta", "La forma de riego", "El resultado final", "Las condiciones distintas al tratamiento deben mantenerse comparables."],
    ["Si un estudio encuentra más peces donde hay más vegetación, ¿qué diseño apoya una conclusión causal?", "Variar la vegetación en lugares comparables con controles y repeticiones", "Medir un sitio una sola vez", "Tomar más fotos del mismo pez", "Las comparaciones controladas ayudan a separar el efecto de otros factores."],
  ],
  sociales: [
    ["¿Qué autoridad se ocupa del gobierno local del cantón?", "El municipio", "Una embajada", "Una universidad", "El municipio administra el cantón y sus servicios locales."],
    ["¿Qué ejemplo es una tradición cultural?", "Una celebración comunitaria transmitida entre generaciones", "El tamaño de una calle", "La temperatura de una mañana", "Las prácticas compartidas y transmitidas forman parte de la cultura."],
    ["¿Qué dato de un censo ayuda a planificar nuevas escuelas?", "La cantidad de habitantes en edad escolar por zona", "El nombre de las montañas", "La forma de los mapas", "La edad y distribución de la población ayudan a estimar la demanda escolar."],
    ["¿Cómo comparas el acceso a servicios de dos cantones con tamaños distintos?", "Calculas servicios por habitante y observas su distribución", "Comparas solo sus nombres", "Cuentas los edificios sin considerar la población", "Normalizar por población y revisar la ubicación evita comparaciones engañosas."],
    ["Una encuesta sobre transporte se responde solo en internet. ¿Qué sesgo puede surgir?", "Quedar fuera quienes no tienen acceso a internet", "Todos los resultados serán iguales", "No se podrán calcular porcentajes", "La vía de recolección puede dejar sin representación a un grupo."],
    ["Un programa social coincide con una mejora de asistencia. ¿Cómo lo evalúas con más rigor?", "Comparas periodos y grupos parecidos y buscas otras posibles causas", "Das por hecho que el programa causó todo el cambio", "Consideras solo un testimonio", "La coincidencia por sí sola no establece causalidad."],
  ],
  historia: [
    ["¿Qué periodo viene antes de la colonia?", "Precolombino", "Republicano", "Contemporáneo", "Las sociedades precolombinas anteceden a la colonización europea."],
    ["¿Qué año marca la constitución de Ecuador como república?", "1830", "1492", "2000", "En 1830 Ecuador se separó de la Gran Colombia."],
    ["¿Para qué sirve una línea de tiempo?", "Para comparar el orden y la distancia temporal entre hechos", "Para decidir cuáles hechos son verdaderos", "Para sustituir todas las fuentes", "Ubicar los hechos en el tiempo ayuda a ver secuencias y conexiones."],
    ["¿Qué caracteriza una fuente primaria?", "Es un testimonio o registro de la época estudiada", "Se escribió siempre varios siglos después", "No tiene autor ni fecha", "Una fuente primaria proviene directamente del periodo, hecho o experiencia."],
    ["Dos periódicos de la época narran un hecho de forma distinta. ¿Qué debes considerar?", "Sus públicos, sus autores y el propósito de cada publicación", "Únicamente el tamaño de las páginas", "El orden alfabético de los títulos", "La procedencia de una fuente ayuda a entender su perspectiva."],
    ["¿Cómo analizarías una explicación histórica que atribuye un cambio a una sola causa?", "Contrastas evidencia para esa causa y examinas otros factores y su relación", "La aceptas por ser sencilla", "La sustituyes por una causa al azar", "La historia suele exigir comparar causas, contextos y su peso relativo."],
  ],
  geografia: [
    ["¿Qué dirección se sitúa frente al norte?", "Sur", "Este", "Oeste", "Norte y sur son direcciones opuestas."],
    ["En un mapa de 1 cm por 2 km, ¿qué distancia real son 5 cm?", "10 km", "7 km", "2,5 km", "Multiplica los cinco centímetros por los dos kilómetros que representa cada uno."],
    ["¿Qué indican curvas de nivel muy juntas?", "Una pendiente marcada", "Un terreno completamente plano", "El límite de un país", "A poca distancia horizontal se produce un cambio grande de altitud."],
    ["¿Qué dato permite comparar la concentración de población en regiones distintas?", "Habitantes por unidad de área", "Solo el número de habitantes", "Solo el número de edificios", "La densidad relaciona población y superficie."],
    ["Para ubicar zonas expuestas a inundaciones, ¿qué capas cruzarías?", "Zonas inundables y viviendas", "Límites de países y husos horarios", "Años de fundación y banderas", "Combinar amenaza y ubicación de viviendas muestra quiénes están expuestos."],
    ["Una zona tiene mayor riesgo aunque recibe menos lluvia. ¿Qué información permite explicar esa diferencia?", "Drenaje, relieve, ocupación del suelo y exposición de la población", "Solo los nombres de los barrios", "Únicamente el promedio nacional", "El riesgo integra amenaza, exposición y vulnerabilidad."],
  ],
  biologia: [
    ["¿Cuál es la unidad básica de los seres vivos?", "Célula", "Órgano", "Ecosistema", "La célula es la unidad estructural y funcional básica de la vida."],
    ["¿Qué sistema distribuye nutrientes y oxígeno por el cuerpo?", "Circulatorio", "Esquelético", "Digestivo por sí solo", "La sangre transporta sustancias esenciales a los tejidos."],
    ["¿Qué estructura celular controla el intercambio con el medio?", "Membrana plasmática", "Núcleo por sí solo", "Ribosoma", "La membrana regula el paso de sustancias."],
    ["¿Qué suele ocurrir con una célula animal en un medio muy concentrado en solutos?", "Pierde agua por ósmosis", "Produce agua de la nada", "El agua siempre entra", "El agua tiende a pasar hacia la solución con mayor concentración de solutos."],
    ["¿Qué diferencia un rasgo heredado de un cambio adquirido?", "El rasgo heredado se relaciona con información genética transmisible", "Todo cambio adquirido pasa directamente a la descendencia", "La herencia depende solo del clima", "La herencia biológica se transmite por información genética."],
    ["Una población de insectos cambia tras varios años de frío. ¿Qué evidencia apoya selección natural?", "Los rasgos heredables que favorecen sobrevivir al frío se vuelven más frecuentes", "Todos los individuos deciden cambiar al mismo tiempo", "El color del cielo cambia", "La selección puede aumentar la frecuencia de rasgos heredables que favorecen la supervivencia o reproducción."],
  ],
  quimica: [
    ["¿Cuál es una sustancia pura compuesta por un solo elemento?", "Oxígeno", "Aire", "Agua con sal", "El oxígeno contiene átomos de un solo elemento."],
    ["Al disolver 5 g de azúcar en agua, ¿cuál es el soluto?", "Azúcar", "Agua", "Recipiente", "El soluto es la sustancia disuelta."],
    ["Disuelves 16 g de sal en 4 L de solución. ¿Cuál es la concentración?", "4 g/L", "20 g/L", "64 g/L", "Divide la masa del soluto por el volumen de la solución."],
    ["En 2H₂ + O₂ → 2H₂O, ¿cuántos átomos de oxígeno hay en los productos?", "2", "1", "4", "Se forman dos moléculas, cada una con un átomo de oxígeno."],
    ["Tienes 2 L a 9 g/L y agregas 4 L de agua. ¿Cuál es la concentración final?", "3 g/L", "6 g/L", "18 g/L", "Se conservan 18 g de soluto y el volumen final es 6 L."],
    ["Mezclas 2 L a 6 g/L con 3 L a 4 g/L de la misma sustancia. Si los volúmenes se suman, ¿cuál es la concentración final?", "4,8 g/L", "5 g/L", "10 g/L", "Suma 12 g de cada solución y divide los 24 g por 5 L."],
  ],
  fisica: [
    ["¿Qué magnitud se mide en metros?", "Longitud", "Tiempo", "Masa", "El metro es la unidad de longitud."],
    ["Caminas 60 m en 15 s. ¿Cuál es tu rapidez media?", "4 m/s", "15 m/s", "75 m/s", "Divide distancia por tiempo."],
    ["Si un objeto pasa de 4 a 16 m/s en 6 s, ¿cuál es su aceleración media?", "2 m/s²", "12 m/s²", "72 m/s²", "Divide el cambio de velocidad entre el tiempo."],
    ["Aplicas 20 N en la misma dirección del movimiento y avanzas 7 m. ¿Qué trabajo realizas?", "140 J", "27 J", "2,86 J", "El trabajo es fuerza por desplazamiento cuando tienen la misma dirección."],
    ["Un levantamiento requiere 180 J en 6 s. Si se hace el mismo trabajo en 3 s, ¿cómo cambia la potencia?", "Se duplica", "Se reduce a la mitad", "Se mantiene igual", "La potencia es trabajo dividido por tiempo."],
    ["Una máquina recibe 600 J y entrega 450 J útiles en 5 s. ¿Cuál es su potencia útil?", "90 W", "120 W", "30 W", "Usa la energía útil de 450 J como numerador y divide por 5 s."],
  ],
  arte: [
    ["¿Qué elemento visual describe cómo se siente o parece sentirse una superficie?", "Textura", "Compás", "Silencio", "La textura puede percibirse con la vista o el tacto."],
    ["¿Qué género representa un espacio natural?", "Paisaje", "Retrato", "Autorretrato", "El paisaje pone el entorno en primer plano."],
    ["¿Cómo destacarías una figura en un cartel?", "Con contraste de color o tamaño", "Usando un fondo idéntico a la figura", "Reduciendo al mínimo todas las diferencias", "El contraste dirige la mirada."],
    ["¿Por qué agrupar fechas de una exposición en una sola zona del cartel?", "Para facilitar la lectura y reflejar su relación", "Para que todas se confundan", "Para eliminar la jerarquía del título", "La proximidad indica que los datos forman un grupo."],
    ["¿Qué decisión favorece que una señal se entienda desde lejos?", "Usar alto contraste y formas sencillas", "Añadir detalles muy finos y textos largos", "Usar letras pequeñas sobre un patrón", "La figura debe conservar claridad al verla a distancia."],
    ["Para comparar dos diseños de cartel, ¿qué prueba aporta evidencia útil?", "Mostrar ambos en condiciones similares y medir qué información entiende el público", "Enseñar únicamente el diseño favorito", "Preguntar por colores sin mostrar el cartel", "La comparación controlada ayuda a comprobar cuál comunica mejor."],
  ],
  "fisica-ed": [
    ["¿Qué haces antes de un ejercicio intenso?", "Calentar progresivamente", "Empezar con máxima intensidad", "Evitar beber agua durante todo el día", "Un calentamiento gradual prepara el cuerpo."],
    ["¿Qué capacidad ayuda a mantener el cuerpo estable al caminar por una línea?", "Equilibrio", "Fuerza máxima de brazos", "Velocidad de lectura", "El equilibrio permite controlar la postura."],
    ["¿Qué conviene hacer después de la parte intensa de una sesión?", "Bajar la intensidad de forma gradual", "Terminar con el esfuerzo más intenso", "Contener la respiración", "La vuelta a la calma ayuda a reducir el esfuerzo progresivamente."],
    ["¿Cómo ajustarías un juego si algunas personas no reciben pases?", "Acordar una regla que reparta las oportunidades", "Reducir su tiempo de juego", "Premiar solo al equipo que excluye", "Un ajuste de reglas puede favorecer la participación."],
    ["¿Qué registro ayuda a comparar tu resistencia de una semana a otra?", "La distancia y el esfuerzo en una actividad equivalente", "Solo el color de la ropa", "Una actividad distinta sin datos", "Mantener condiciones similares hace comparables los resultados."],
    ["¿Cómo evaluarías una estrategia inclusiva para un torneo escolar?", "Observar tiempos y participación de todos y pedir retroalimentación", "Medir solo el marcador final", "Escuchar únicamente al equipo ganador", "La inclusión se evalúa con la participación real y la experiencia del conjunto."],
  ],
  tecnologia: [
    ["¿Qué haces para conservar una copia de un trabajo?", "Guardar una copia de seguridad", "Cambiar el color de la pantalla", "Cerrar la ventana sin guardar", "Un respaldo permite restaurar el archivo."],
    ["¿En qué formato es común guardar una foto?", ".jpg", ".mp3", ".txt", "JPG se usa habitualmente para imágenes fotográficas."],
    ["¿Qué hace un filtro en una hoja de cálculo?", "Muestra las filas que cumplen una condición", "Borra todas las fórmulas", "Multiplica todos los datos", "Filtrar cambia qué se ve sin borrar los registros."],
    ["Una instrucción se repite cuatro veces y suma 3 a un valor que empezó en 2. ¿Cuál es el resultado?", "14", "10", "12", "Suma 2 + 4 × 3."],
    ["¿Qué sucede si una regla requiere nota ≥ 7 y asistencia ≥ 80 % y una persona tiene 8 y 75 %?", "No cumple la asistencia", "Cumple porque su nota basta", "Cumple porque 75 es mayor que 80", "La conjunción «y» exige que ambas condiciones sean verdaderas."],
    ["Si un algoritmo debe clasificar notas desde 7, ¿qué conjunto de pruebas detecta mejor errores de límites?", "6,9; 7; 7,1", "Solo 10", "Solo tres notas idénticas de 9", "Prueba justo antes, en y justo después del umbral."],
  ],
  ciudadania: [
    ["¿Qué conducta ayuda a cuidar la convivencia?", "Escuchar a quien habla", "Interrumpir siempre", "Burlarse de quien discrepa", "La escucha da espacio a que todas las voces se expresen."],
    ["¿Qué acción es un deber con un espacio compartido?", "Cuidar las instalaciones", "Impedir que otros las usen", "Dañar los muebles", "El cuidado beneficia a toda la comunidad."],
    ["¿Por qué una elección puede usar voto secreto?", "Para que cada persona vote sin presiones", "Para que nadie pueda votar", "Para ocultar los resultados públicos", "El secreto protege la libertad de elegir."],
    ["La clase quiere usar un espacio con barreras para algunas personas. ¿Qué decisión mejora la participación?", "Buscar junto al grupo una alternativa accesible", "Pedir a quienes no pueden entrar que esperen fuera", "Mantener la decisión sin escuchar", "La accesibilidad permite participar en pie de igualdad."],
    ["¿Qué indicador permite evaluar una campaña escolar contra los residuos?", "Peso de residuos antes y después durante periodos comparables", "Tamaño del cartel de la campaña", "Ceremonias realizadas sin medir residuos", "Mide aquello que la campaña pretendía cambiar."],
    ["Un consejo escolar dispone de presupuesto limitado. ¿Qué procedimiento favorece una asignación justa?", "Publicar criterios, comparar necesidades y explicar la decisión", "Asignar dinero en secreto", "Favorecer a quien presentó primero sin más criterios", "La transparencia y los criterios compartidos permiten revisar la decisión."],
  ],
  filosofia: [
    ["¿Qué pregunta invita a reflexionar sobre valores?", "¿Qué hace justo un acuerdo?", "¿Cuántas aulas hay?", "¿Qué hora es?", "Una pregunta ética examina criterios y valores."],
    ["¿Qué función tiene una premisa en un argumento?", "Apoyar una conclusión", "Adornar el texto", "Indicar cuántas palabras hay", "Las premisas aportan razones."],
    ["¿Qué refuta «todos los libros de esta mesa son de historia»?", "Un libro de ciencias situado en esa mesa", "Una foto de otro salón", "Otro libro de historia", "Un contraejemplo basta para una afirmación universal."],
    ["Si todos los integrantes asistieron y Ana es integrante, ¿qué concluyes?", "Ana asistió", "Solo Ana asistió", "Ana dirige el grupo", "La premisa general se aplica a una integrante."],
    ["Si estudias, apruebas. Paula aprobó. ¿Se deduce necesariamente que estudió?", "No, el enunciado solo establece una condición suficiente", "Sí, por el solo hecho de aprobar", "No, porque estudiar impide aprobar", "Afirmar el resultado no demuestra que se dio una causa suficiente concreta."],
    ["Al evaluar un dilema entre privacidad y transparencia, ¿qué hace sólida una justificación?", "Comparar obligaciones, consecuencias y alternativas pertinentes", "Decidir según quién habla más fuerte", "Repetir una opinión sin razones", "Una justificación hace explícitos los criterios y explica cómo se ponderan."],
  ],
  emprendimiento: [
    ["Compras 3 cuadernos a $2 cada uno. ¿Cuánto pagas?", "$6", "$5", "$9", "Multiplica el precio unitario por la cantidad."],
    ["¿Qué es un presupuesto?", "Un plan de ingresos y gastos", "Una lista de colores", "La ganancia asegurada del año", "El presupuesto anticipa de dónde saldrá el dinero y cómo se usará."],
    ["Si fabricar cuesta $4 por unidad y vendes a $7, ¿cuál es el margen por unidad antes de gastos fijos?", "$3", "$11", "$7", "Resta el costo variable al precio de venta."],
    ["Tus gastos fijos son $60 y ganas $3 por unidad antes de esos gastos. ¿Cuántas ventas los cubren?", "20", "63", "180", "Divide el gasto fijo por el margen unitario."],
    ["Vendes a $20, el costo variable es $11 y haces un descuento del 10 %. ¿Cuál es el nuevo margen por unidad?", "$7", "$9", "$2", "Después del descuento el precio es $18. Resta $11 para obtener $7."],
    ["El plan A cuesta $120 más $2 por unidad y el B cuesta $60 más $5 por unidad. Para 30 unidades, ¿cuál sale más barato y por cuánto?", "A, por $30", "B, por $30", "Cuestan lo mismo", "A cuesta $180 y B cuesta $210. La diferencia es $30."],
  ],
};

export const courseChallenges = Object.fromEntries(Object.entries(lessons).map(([subject, entries]) => {
  if (entries.length !== schoolCourses.length) throw Error("Faltan cursos para " + subject);
  return [subject, entries.map(([prompt, answer, a, b, reason], index) => {
    const course = schoolCourses[index].id;
    return [`${subject}-${course}-aplica`, prompt, answer, [a, b], reason, 2, course];
  })];
}));
