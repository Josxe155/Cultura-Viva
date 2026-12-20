// Entries use stable IDs so a solved exercise can be credited only once.
const banks = {
  matematicas: [
    ["mat-mediamitad", 0, "La mitad de 18 estudiantes trajo un libro. ¿Cuántos trajeron uno?", "9", "number", "La mitad de 18 es 18 ÷ 2 = 9."],
    ["mat-perimetro", 0, "Un cuadrado mide 7 m de lado. ¿Cuántos metros mide su perímetro?", "28", "number", "Suma los cuatro lados: 7 × 4 = 28."],
    ["mat-bici", 1, "Una bicicleta cuesta $160. Pagas el 35 % al inicio. ¿Cuánto falta por pagar?", "104", "number", "Pagas $56 al inicio. Falta 160 − 56 = 104."],
    ["mat-fraccionresto", 1, "Una botella contiene 1,5 litros. Sirves un tercio. ¿Cuántos litros quedan?", "1", "number", "Sirves 0,5 litros. Queda 1 litro."],
    ["mat-suscrip", 2, "Un plan A cuesta $10 fijos y $2 por clase. Un plan B cuesta $4 fijos y $4 por clase. ¿Con cuántas clases cuestan lo mismo?", "3", "number", "Iguala 10 + 2x = 4 + 4x. Se obtiene 6 = 2x."],
    ["mat-area-camino", 2, "Un huerto rectangular de 10 × 8 m tiene un camino de 1 m de ancho por todo el borde interior. ¿Cuántos m² quedan para sembrar?", "48", "number", "Resta 2 m a cada dimensión. Queda un rectángulo de 8 × 6 m."],
  ],
  ingles: [
    ["eng-greet", 0, "Son las 8:00 a. m. ¿Cuál es el saludo usual?", "Good morning.", ["Good night.", "Good afternoon.", "See you tomorrow."], "«Good morning» se usa por la mañana."],
    ["eng-own", 0, "Completa «This is ___ notebook» para decir que es mi cuaderno.", "my", ["me", "I", "you"], "El posesivo «my» va antes del sustantivo."],
    ["eng-invite", 1, "Elige una respuesta amable para aceptar «Would you like to join our book club?»", "Yes, I’d love to.", ["No, thanks.", "I am a book.", "It is on the desk."], "«I’d love to» expresa que aceptas con gusto."],
    ["eng-transit", 1, "Ordena los fragmentos para preguntar cómo llegar a la biblioteca.", "Q|W|L", [["L","the library?"],["Q","Excuse me, how"],["W","do I get to"]], "En preguntas con «how», el auxiliar «do» va antes del sujeto «I»."],
    ["eng-condition", 2, "Completa «If it rains tomorrow, we ___ the match indoors.»", "will play", ["played", "have played", "would have played"], "Usa presente en la condición y «will» para la consecuencia futura probable."],
    ["eng-inference", 2, "Lee «Ana borrowed an umbrella before leaving. The sky was dark.» ¿Qué conclusión se apoya mejor en el texto?", "Ana thought it might rain.", ["Ana wanted to buy a book.", "Ana had already finished school.", "Ana disliked umbrellas."], "La combinación de cielo oscuro y paraguas sugiere que anticipó lluvia."],
  ],
  lengua: [
    ["len-verbo", 0, "Identifica el verbo en «El consejo estudiantil propone cambios».", "propone", ["consejo", "estudiantil", "cambios"], "«Propone» expresa la acción del sujeto."],
    ["len-signos", 0, "¿Cuál es la forma correcta de escribir una pregunta directa?", "¿Dónde está el aula?", ["Dónde está el aula.", "Dónde está el aula?", "¿Dónde está el aula."], "Las preguntas directas llevan signo de apertura y cierre."],
    ["len-orden", 1, "Ordena las partes para redactar un párrafo argumentativo.", "T|R|E", [["E","Presentar un ejemplo que apoye la razón"],["R","Explicar una razón"],["T","Enunciar la idea principal"]], "Primero plantea tu postura, luego explica por qué y aporta evidencia."],
    ["len-resumen", 1, "¿Qué debe conservar un buen resumen de una noticia?", "Los hechos principales", ["Todas las frases decorativas", "Las opiniones del lector", "Solo el titular"], "Resume la información esencial respetando el sentido del original."],
    ["len-fuente", 2, "Un artículo afirma que se duplicó el reciclaje sin citar datos. ¿Qué conviene pedir?", "La fuente, el periodo medido y las cifras de ambos periodos", ["Un título más corto", "Una foto más colorida", "Un párrafo con más adjetivos"], "Las cifras, su origen y el periodo permiten verificar la comparación."],
    ["len-implicito", 2, "Lee «El aula quedó en silencio cuando el director levantó la mano». ¿Qué se puede inferir con más fundamento?", "El gesto pidió atención", ["El director salió de inmediato", "No había estudiantes", "Terminó el año escolar"], "El silencio posterior al gesto apoya la inferencia de que se pidió atención."],
  ],
  naturales: [
    ["nat-sol", 0, "¿Cuál es la fuente principal de energía de una planta en su ambiente natural?", "La luz del Sol", ["El suelo por sí solo", "La lluvia por sí sola", "El viento"], "La planta usa la energía de la luz para realizar la fotosíntesis."],
    ["nat-estado", 0, "¿Cómo se llama el cambio de agua líquida a vapor?", "Evaporación", ["Condensación", "Solidificación", "Fusión"], "Durante la evaporación, el agua pasa del estado líquido al gaseoso."],
    ["nat-cadena", 1, "Ordena la cadena alimentaria desde el productor.", "H|C|Z", [["C","Conejo"],["Z","Zorro"],["H","Hierba"]], "La energía pasa de la hierba al conejo y de este al zorro."],
    ["nat-datos", 1, "Dos plantas reciben la misma luz. Una recibe más agua. ¿Qué variable se está cambiando?", "La cantidad de agua", ["La luz", "La especie de planta", "La fecha de medición"], "La cantidad de agua es la variable manipulada."],
    ["nat-contaminacion", 2, "Hay menos peces río abajo que río arriba. ¿Qué plan aporta evidencia para investigar la causa?", "Medir agua y peces en varios puntos y repetir en distintas fechas", ["Contar un pez en una sola visita", "Cambiar los nombres de los lugares", "Medir solo el tamaño de las piedras"], "Variar los sitios y repetir mediciones ayuda a distinguir patrones de casos aislados."],
    ["nat-sostenible", 2, "¿Qué comparación permite saber si un huerto escolar usa el agua con más eficiencia después de un cambio?", "Litros de agua por kilogramo cosechado antes y después", ["Solo el número de regaderas", "La edad de quienes riegan", "Solo la superficie del patio"], "Relacionar agua usada y cosecha permite comparar con una misma unidad."],
  ],
  sociales: [
    ["soc-canton", 0, "¿Qué entidad organiza los servicios municipales de un cantón?", "El municipio", ["Una biblioteca privada", "Una embajada", "El consejo estudiantil"], "El municipio gobierna y presta servicios dentro del cantón."],
    ["soc-identidad", 0, "¿Qué ejemplo muestra patrimonio cultural inmaterial?", "Una tradición oral de la comunidad", ["Un puente de piedra", "Un edificio histórico", "Una vasija arqueológica"], "Las tradiciones transmitidas por las personas forman patrimonio inmaterial."],
    ["soc-censo", 1, "¿Qué aporta un censo nacional?", "Datos de población y vivienda", ["Solo opiniones sobre política", "Únicamente nombres de ciudades", "Pronósticos diarios de lluvia"], "El censo reúne información para conocer cómo vive la población."],
    ["soc-participa", 1, "Ordena un proceso de participación barrial.", "P|A|S", [["S","Dar seguimiento al acuerdo"],["P","Identificar el problema"],["A","Acordar una acción"]], "Primero se entiende el problema, luego se acuerda una solución y se evalúa."],
    ["soc-barrios", 2, "Dos barrios tienen 4 bibliotecas cada uno. ¿Qué dato permite comparar mejor el acceso?", "Habitantes y distancia a las bibliotecas de cada barrio", ["El color de las paredes", "El nombre de cada barrio", "Cuántas letras hay en cada letrero"], "La cantidad total no muestra cuántas personas atiende cada biblioteca ni qué tan cerca queda."],
    ["soc-encuesta", 2, "Una encuesta sobre transporte se hizo solo en un colegio. ¿Qué límite tiene?", "Sus resultados no representan necesariamente a todo el cantón", ["Todas las respuestas son falsas", "No se pueden contar las respuestas", "El colegio no es parte del cantón"], "Una muestra de un solo lugar puede representar de manera limitada a otros grupos."],
  ],
  historia: [
    ["his-antiguo", 0, "¿Qué periodo es anterior a la época colonial en Ecuador?", "Época precolombina", ["Época republicana", "Siglo XXI", "Década de 1990"], "Las sociedades precolombinas existían antes de la conquista europea."],
    ["his-museo", 0, "¿Qué objeto puede servir como fuente material histórica?", "Una vasija antigua", ["Un rumor actual", "Una predicción", "Una opinión sin fuente"], "Un objeto preservado aporta evidencia sobre técnicas y usos de su época."],
    ["his-linea", 1, "Ordena los años del más antiguo al más reciente.", "A|B|C", [["B","1830"],["C","2000"],["A","1809"]], "La línea de tiempo permite ordenar y comparar hechos."],
    ["his-dato", 1, "¿Qué debes comprobar primero al usar una fotografía histórica?", "Su fecha, autoría y contexto", ["El número de veces que se compartió", "El color del marco", "La opinión de un solo visitante"], "Un contexto verificado ayuda a interpretar qué representa la imagen."],
    ["his-voces", 2, "Un libro cuenta una protesta usando solo un informe oficial. ¿Cómo amplías el análisis?", "Comparas ese informe con testimonios y otras fuentes de la época", ["Borras las fechas del informe", "Repites la conclusión sin revisar más", "Sustituyes el informe por un rumor"], "La comparación permite ver diferencias de perspectiva e información omitida."],
    ["his-cambio", 2, "¿Cómo distinguirías continuidad y cambio entre dos periodos?", "Comparas la misma práctica en ambos periodos y documentas qué se mantiene y qué cambia", ["Lees una sola fuente de cada periodo sin compararlas", "Solo ordenas dos fechas", "Eliges la fuente con la imagen más antigua"], "Comparar la misma práctica permite separar permanencias y transformaciones."],
  ],
  geografia: [
    ["geo-oceano", 0, "¿Qué océano baña la costa de Ecuador?", "Pacífico", ["Atlántico", "Índico", "Ártico"], "Ecuador está en la costa del océano Pacífico."],
    ["geo-orientacion", 0, "En un mapa orientado con el norte arriba, ¿qué dirección queda abajo?", "Sur", ["Este", "Oeste", "Norte"], "En esa orientación, sur queda al lado opuesto del norte."],
    ["geo-distancia", 1, "Si 1 cm representa 5 km, ¿cuántos km corresponden a 7 cm?", "35", "number", "Multiplica la distancia del mapa por 5 km por centímetro."],
    ["geo-relieve", 1, "¿Qué indican curvas de nivel muy juntas en un mapa?", "Una pendiente pronunciada", ["Un terreno completamente plano", "Un lago necesariamente profundo", "Un límite internacional"], "La altitud cambia mucho en una distancia horizontal pequeña."],
    ["geo-escala-area", 2, "En un mapa, 1 cm representa 3 km. Una zona rectangular mide 2 × 4 cm. ¿Qué área real tiene en km²?", "72", "number", "Los lados reales miden 6 y 12 km. Su producto es 72 km²."],
    ["geo-acceso", 2, "¿Qué mapa ayudaría más a planificar una salida segura durante inundaciones?", "Un mapa de zonas inundables, rutas y refugios", ["Uno con escudos cantonales", "Uno con montañas de otro país", "Uno con la historia del ferrocarril"], "Cruzar peligro, rutas y refugios permite decidir a dónde ir."],
  ],
  biologia: [
    ["bio-organos", 0, "¿Qué órgano bombea sangre por el cuerpo?", "Corazón", ["Hígado", "Estómago", "Pulmón"], "El corazón impulsa la sangre a través del sistema circulatorio."],
    ["bio-flor", 0, "¿Qué parte suele atraer polinizadores con su color?", "Los pétalos", ["Las raíces", "El tallo por dentro", "La corteza"], "Muchos pétalos ayudan a atraer polinizadores."],
    ["bio-tejido", 1, "Ordena los niveles de organización del menor al mayor.", "C|T|O", [["O","Órgano"],["C","Célula"],["T","Tejido"]], "Células organizadas forman tejidos, y tejidos diferentes forman órganos."],
    ["bio-energia", 1, "¿Qué orgánulo participa especialmente en la obtención de ATP durante la respiración celular?", "Mitocondria", ["Núcleo", "Vacuola central", "Pared celular"], "La mitocondria participa en la producción de ATP en células eucariotas."],
    ["bio-diversidad-pobl", 2, "Dos poblaciones tienen el mismo tamaño, pero una tiene más variedad genética. ¿Qué puede favorecer esa variedad?", "Diferencias que ayudan a algunos individuos ante cambios del ambiente", ["Que todos reaccionen igual", "Que desaparezca la selección natural", "Que todos sobrevivan necesariamente"], "La diversidad hace posible que algunos individuos posean rasgos favorables bajo condiciones nuevas."],
    ["bio-control", 2, "Para investigar si el tipo de sustrato afecta la germinación, ¿qué puedes mantener constante?", "La especie de semilla, la luz y la cantidad de agua", ["El tipo de sustrato", "El resultado final", "El número de semillas que germinan"], "Controlar las otras variables permite comparar el efecto del sustrato."],
  ],
  quimica: [
    ["qui-elemento", 0, "¿Cuál de estas sustancias es un elemento químico?", "Oxígeno", ["Agua", "Sal de mesa", "Aire"], "El oxígeno está formado por átomos del mismo elemento."],
    ["qui-soluto", 0, "Al disolver azúcar en agua, ¿cuál es el soluto?", "El azúcar", ["El agua", "El vaso", "El vapor de agua"], "El soluto es la sustancia que se disuelve."],
    ["qui-concentracion", 1, "Disuelves 12 g de sal en una solución final de 3 L. ¿Cuál es la concentración en g/L?", "4", "number", "Divide la masa disuelta entre el volumen final."],
    ["qui-filtra", 1, "¿Qué técnica separa arena insoluble del agua?", "Filtración", ["Evaporación inmediata", "Imantación", "Fusión"], "Un filtro retiene la arena y permite pasar al líquido."],
    ["qui-diluye", 2, "Tienes 2 L de solución con 9 g de sal por litro. Agregas 1 L de agua. ¿Cuál es la nueva concentración en g/L?", "6", "number", "La masa sigue siendo 18 g. Divide entre el volumen final de 3 L."],
    ["qui-masa", 2, "En un recipiente cerrado, dos reactivos pesan en conjunto 42 g antes de reaccionar. ¿Cuántos gramos pesan en total los productos?", "42", "number", "La masa total se conserva en un sistema cerrado."],
  ],
  fisica: [
    ["fis-unidad", 0, "¿Cuál es la unidad básica de longitud en el Sistema Internacional?", "Metro", ["Segundo", "Newton", "Vatio"], "El metro mide longitud."],
    ["fis-calor", 0, "Al poner un cubo de hielo en agua tibia, ¿en qué sentido se transfiere el calor?", "Del agua al hielo", ["Del hielo al agua", "El calor no se transfiere", "Solo del vaso al aire"], "El calor va espontáneamente del cuerpo más caliente al más frío."],
    ["fis-aceleracion", 1, "Una pelota pasa de 3 a 15 m/s en 4 s. ¿Cuál es su aceleración media en m/s²?", "3", "number", "Divide el cambio de velocidad, 12 m/s, entre 4 segundos."],
    ["fis-fuerzas", 1, "Una fuerza de 12 N hacia la derecha y otra de 7 N hacia la izquierda actúan sobre un objeto. ¿Cuántos newtons mide la fuerza resultante?", "5", "number", "Las fuerzas actúan en direcciones opuestas. Su diferencia es 5 N."],
    ["fis-media", 2, "Caminas 60 m en 20 s, descansas 10 s y avanzas 90 m en 30 s. ¿Cuál es tu rapidez media de todo el recorrido en m/s?", "2.5", "number", "Recorres 150 m en 60 s incluyendo la pausa. Divide 150 entre 60."],
    ["fis-potencia", 2, "Una persona eleva una caja con una fuerza constante de 50 N a una altura de 4 m en 5 s. ¿Cuál es la potencia media en vatios?", "40", "number", "El trabajo es 50 × 4 = 200 J. Divide por los 5 s."],
  ],
  arte: [
    ["art-textura", 0, "¿Qué elemento visual describe cómo parece sentirse una superficie?", "Textura", ["Ritmo musical", "Acto", "Volumen sonoro"], "La textura describe la apariencia o sensación de una superficie."],
    ["art-retrato", 0, "¿Cómo se llama una obra que representa a una persona?", "Retrato", ["Paisaje", "Bodegón", "Partitura"], "El retrato representa a una persona o a varias."],
    ["art-enfasis", 1, "¿Cómo guiarías la vista hacia una figura en un collage?", "Con un contraste visible entre la figura y el fondo", ["Repitiendo el mismo tono en todo", "Pegando la figura detrás de las demás", "Quitando el espacio entre elementos"], "El contraste da énfasis y facilita distinguir la figura."],
    ["art-ritmo", 1, "¿Qué recurso crea ritmo visual en un mural?", "Repetir formas con variaciones", ["Borrar toda semejanza entre formas", "Usar una sola mancha uniforme", "Ocultar todo detalle"], "La repetición y la variación organizan la mirada."],
    ["art-cartel", 2, "Un cartel tiene un título, tres fechas y un lugar. ¿Qué decisión crea jerarquía visual clara?", "Destacar el título y agrupar fechas y lugar con estilos coherentes", ["Dar a cada palabra un tamaño al azar", "Usar solo mayúsculas diminutas", "Colocar información encima de texturas intensas"], "El tamaño, la agrupación y el contraste ordenan qué debe leerse primero."],
    ["art-guion", 2, "Ordena una adaptación teatral para trabajar en equipo.", "L|E|P", [["P","Presentar la escena revisada"],["L","Leer y adaptar la historia"],["E","Ensayar, recibir comentarios y ajustar"]], "Una adaptación parte del texto, se prueba en ensayo y se presenta tras revisarla."],
  ],
  "fisica-ed": [
    ["edf-hidrata", 0, "¿Qué conviene hacer durante una pausa de actividad física?", "Beber agua si se necesita", ["Evitar siempre el agua", "Seguir a máxima velocidad", "Contener la respiración"], "Las pausas permiten regular el esfuerzo y atender la hidratación."],
    ["edf-respeto", 0, "¿Qué conducta ayuda al juego limpio?", "Respetar turnos y reglas", ["Interrumpir siempre", "Cambiar las reglas sin avisar", "Culpar al equipo rival"], "El juego limpio protege la convivencia durante la actividad."],
    ["edf-ronda", 1, "Ordena las partes de una sesión de actividad física.", "C|A|V", [["V","Vuelta a la calma"],["C","Calentamiento progresivo"],["A","Actividad principal"]], "Prepararse primero y bajar la intensidad al final ayudan a organizar el esfuerzo."],
    ["edf-equilibrio", 1, "¿Qué habilidad usas al mantenerte sobre un pie?", "Equilibrio", ["Rapidez de lectura", "Fuerza máxima de brazos", "Capacidad de lanzamiento"], "El equilibrio te permite conservar una postura estable."],
    ["edf-inclusion-ronda", 2, "En un juego, algunos compañeros casi nunca reciben el balón. ¿Qué ajuste favorece su participación?", "Acordar turnos y una regla de pases entre distintos integrantes", ["Hacer que jueguen siempre quienes más anotan", "Eliminar toda cooperación", "Reducir el tiempo de los compañeros"], "Una regla de pases da a más integrantes la oportunidad de participar."],
    ["edf-meta", 2, "Quieres mejorar tu resistencia en cuatro semanas. ¿Cómo compruebas tu avance de forma comparable?", "Repetir la misma actividad en condiciones similares y registrar el esfuerzo", ["Cambiar de prueba cada día sin registrar nada", "Compararte con personas de otro curso", "Medir solo el color de las zapatillas"], "Una prueba repetida en condiciones similares permite comparar tu propio avance."],
  ],
  tecnologia: [
    ["tec-archivo", 0, "¿Qué extensión se usa normalmente para una imagen fotográfica comprimida?", ".jpg", [".mp3", ".txt", ".csv"], "JPG suele utilizarse para fotografías."],
    ["tec-respaldo", 0, "¿Qué medida ayuda a recuperar un trabajo si se pierde el archivo principal?", "Guardar una copia de seguridad", ["Cambiar el color de la pantalla", "Cerrar el teclado", "Borrar las carpetas antiguas sin revisar"], "Una copia en otra ubicación permite restaurar el archivo."],
    ["tec-filtro", 1, "En una hoja de cálculo, ¿para qué sirve filtrar una tabla?", "Para mostrar solo filas que cumplen una condición", ["Para eliminar todas las filas", "Para cambiar automáticamente los datos", "Para duplicar cada número"], "Filtrar cambia qué se muestra y conserva los datos de origen."],
    ["tec-prueba", 1, "Ordena el proceso de revisar un algoritmo.", "L|P|C", [["C","Corregir y repetir la prueba"],["P","Probar con datos conocidos"],["L","Leer qué resultado debe producir"]], "Entender el resultado esperado facilita reconocer y corregir fallos."],
    ["tec-condicion-doble", 2, "Una regla exige nota ≥ 7 y asistencia ≥ 80 %. Una persona tiene 8 y 75 %. ¿Qué sucede según la regla?", "No cumple, porque falla la asistencia", ["Cumple, porque la nota basta", "Cumple, porque 75 es mayor que 80", "La decisión es imposible"], "Con «y», ambas condiciones deben cumplirse."],
    ["tec-datos-faltan", 2, "Una tabla usa celdas vacías para datos faltantes. ¿Por qué no conviene reemplazarlas por cero al calcular la media?", "Porque cero es un valor medido y puede sesgar el promedio", ["Porque no se puede sumar cero", "Porque el promedio siempre será igual", "Porque las celdas vacías multiplican los valores"], "Un dato faltante no significa que su valor sea cero."],
  ],
  ciudadania: [
    ["ciu-deber", 0, "¿Qué acción cuida un espacio público?", "Depositar los residuos en los lugares habilitados", ["Dejar basura en el suelo", "Pintar sin permiso", "Dañar una banca"], "Cuidar lo compartido ayuda a que otras personas puedan usarlo."],
    ["ciu-escucha", 0, "¿Qué comportamiento favorece un diálogo respetuoso?", "Escuchar antes de responder", ["Interrumpir siempre", "Insultar a quien discrepa", "Ignorar todas las ideas"], "Escuchar permite entender el punto de vista de otras personas."],
    ["ciu-acuerdo", 1, "Ordena los pasos para lograr un acuerdo de curso.", "E|P|A", [["A","Acordar y revisar la decisión"],["P","Proponer soluciones"],["E","Escuchar las necesidades del grupo"]], "Conocer las necesidades permite proponer y evaluar soluciones pertinentes."],
    ["ciu-voto", 1, "¿Para qué sirve el voto secreto en una elección?", "Para que cada persona pueda decidir sin presión", ["Para anular los votos", "Para evitar comunicar los resultados", "Para impedir que todos participen"], "El voto secreto protege la libertad de elección."],
    ["ciu-acceso", 2, "La actividad de la mayoría excluye a parte del grupo por su costo. ¿Qué solución respeta mejor la participación?", "Buscar con el grupo una opción accesible y revisar el acuerdo", ["Excluir públicamente a quienes no puedan pagar", "Mantener la decisión sin escuchar", "Cerrar la actividad solo para quienes votaron a favor"], "La participación equitativa exige considerar las barreras prácticas."],
    ["ciu-evalua", 2, "Un consejo quiere evaluar si su campaña redujo residuos. ¿Con qué evidencia debería comparar?", "Cantidades de residuos antes y después en periodos equivalentes", ["Solo fotos del cartel de la campaña", "El tamaño del grupo que diseñó el logo", "El número de veces que se dijo la palabra reciclaje"], "Usar periodos comparables permite estimar el cambio con más fundamento."],
  ],
  filosofia: [
    ["fil-pregunta", 0, "¿Qué pregunta invita a una reflexión filosófica?", "¿Qué hace justa una decisión?", ["¿Qué hora marca el reloj?", "¿Cuántas sillas hay?", "¿Quién llegó primero hoy?"], "Pregunta por los criterios de justicia, no solo por un hecho concreto."],
    ["fil-razon", 0, "¿Qué hace una razón dentro de un argumento?", "Apoya una conclusión", ["Sustituye toda evidencia", "Cuenta la cantidad de palabras", "Impide toda pregunta"], "Una razón explica por qué convendría aceptar una conclusión."],
    ["fil-conclusion", 1, "«Todos los miembros del grupo asistieron. Luis pertenece al grupo». ¿Qué se concluye?", "Luis asistió", ["Solo asistió Luis", "Luis dirige el grupo", "El grupo se reunió ayer necesariamente"], "La afirmación general se aplica a Luis por pertenecer al grupo."],
    ["fil-contraej", 1, "¿Qué refuta la afirmación «Todos los libros de la mesa son de historia»?", "Encontrar un libro de ciencias en esa mesa", ["Ver otro libro de historia", "Contar cuántas mesas hay", "Preguntar por el color de la mesa"], "Basta un contraejemplo para refutar una afirmación universal."],
    ["fil-condicion", 2, "«Si una figura es cuadrada, tiene cuatro lados». Una figura tiene cuatro lados. ¿Se sigue que es cuadrada?", "No, también podría ser otro cuadrilátero", ["Sí, siempre es cuadrada", "Sí, porque ambos enunciados son equivalentes", "No, porque los cuadrados tienen cinco lados"], "La condición es suficiente en un sentido. Tener cuatro lados no obliga a que sea un cuadrado."],
    ["fil-evidencia", 2, "Alguien dice «Mi idea es correcta porque muchos la creen». ¿Qué falta para evaluarla?", "Razones y evidencias relacionadas con la idea", ["Más gente que repita la idea", "Un título llamativo", "La edad de quien la propuso"], "La popularidad de una afirmación no sustituye evidencia."],
  ],
  emprendimiento: [
    ["emp-ingreso", 0, "Vendes 5 lápices a $2 cada uno. ¿Cuántos dólares ingresan?", "10", "number", "El ingreso es la cantidad vendida multiplicada por el precio."],
    ["emp-prototipo", 0, "¿Qué es un prototipo?", "Una primera versión para probar una idea", ["La ganancia final del año", "Un permiso del municipio", "Una lista de impuestos"], "Un prototipo permite probar y mejorar antes de producir."],
    ["emp-margen", 1, "Vendes cada producto por $9 y hacer cada uno cuesta $5. ¿Cuál es el margen por unidad antes de gastos fijos?", "4", "number", "Resta el costo variable al precio de venta."],
    ["emp-presupuesto", 1, "Ordena un plan para preparar un presupuesto.", "D|C|R", [["R","Revisar si alcanza el dinero"],["D","Definir qué necesitas"],["C","Estimar precios y sumar costos"]], "Primero sabes qué cubrir, luego calculas y finalmente comparas con el dinero disponible."],
    ["emp-equilibrio-nuevo", 2, "Tus costos fijos son $96. Vendes a $8 y cada unidad cuesta $5. ¿Cuántas unidades cubren los costos?", "32", "number", "Cada venta contribuye con $3. Divide 96 entre 3."],
    ["emp-descuento", 2, "Un producto cuesta $6 fabricarlo y se vende por $12. Con un descuento del 25 % en el precio, ¿qué margen queda por unidad?", "3", "number", "El precio baja a $9. Resta $6 de fabricación."],
  ],
};

// Fixed parameters generate additional problems with the same prompts and answers
// across clients and the Firestore rules generator.
for (let n = 1; n <= 12; n++) {
  const people = n + 5;
  const portions = n + 9;
  const grams = n * 5 + 35;
  banks.matematicas.push([
    "mat-receta-v" + n, 1,
    `Una receta para ${people} personas usa ${people * grams} g de arroz. ¿Cuántos gramos necesitas para ${portions} personas?`,
    String(portions * grams), "number",
    `Primero calcula ${grams} g por persona y luego multiplica por ${portions}.`,
  ]);
  const speed = n + 2;
  const first = speed * (10 + n);
  const second = speed * (20 - n);
  banks.fisica.push([
    "fis-pausa-v" + n, 2,
    `Recorres ${first} m en ${10 + n} s, descansas 10 s y luego recorres ${second} m en ${20 - n} s. ¿Cuántos m/s mide tu rapidez media de todo el recorrido?`,
    String(speed * 0.75), "number",
    `La distancia total es ${first + second} m y el tiempo total es 40 s. La pausa también cuenta.`,
  ]);
}
export const extraExercises = Object.fromEntries(Object.entries(banks).map(([subject, entries]) => [
  subject, entries.map(([id, level, prompt, answer, choices, explanation]) => [id, prompt, answer, choices, explanation, level]),
]));
