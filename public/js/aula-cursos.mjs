import { schoolCourses } from "./cursos-escolares.mjs?v=cursos1";

// Each course has three families. Numbered variants have fixed answers in Firestore.
const math = [
  [
    (n) => [`La temperatura es −${n + 2} °C y sube ${n * 2 + 3} °C. ¿En cuántos °C queda?`, n + 1, "Suma el aumento al valor negativo de partida."],
    (n) => [`En un grupo de ${4 * (n + 6)} estudiantes, tres cuartas partes terminaron. ¿Cuántos terminaron?`, 3 * (n + 6), "Divide el total para cuatro y toma tres de esas partes."],
    (n) => [`Un huerto mide ${n + 8} m de largo y ${n + 4} m de ancho. Un cuarto del área es un sendero. ¿Cuántos m² quedan para sembrar?`, (n + 8) * (n + 4) * .75, "Multiplica largo por ancho. Resta un cuarto del área para obtener la zona de siembra."],
  ],
  [
    (n) => [`¿Cuál es el valor de 2³ × ${n + 3}?`, 8 * (n + 3), "Calcula 2³ = 2 × 2 × 2 y luego multiplica por el otro factor."],
    (n) => [`Un bolso cuesta $${20 * (n + 3)} y tiene 15 % de descuento. ¿Cuál es el precio final en dólares?`, 17 * (n + 3), "Al restar el 15 %, queda el 85 % del precio."],
    (n) => {
      const k = n % 3 + 3;
      const x = n + 5;
      return [`Resuelve ${k}(x − 2) + 6 = ${k * (x - 2) + 6}. ¿Cuánto vale x?`, x, "Resta seis a ambos lados, divide por el coeficiente y suma dos."];
    },
  ],
  [
    (n) => [`Los catetos de un triángulo rectángulo miden ${3 * n} cm y ${4 * n} cm. ¿Cuántos cm mide la hipotenusa?`, 5 * n, "Suma los cuadrados de los catetos y calcula la raíz cuadrada."],
    (n) => [`En el sistema x + y = ${3 * n + 8}, x − y = ${n + 2}, ¿cuánto vale x?`, 2 * n + 5, "Suma las ecuaciones para eliminar y. Divide por dos para encontrar x."],
    (n) => [`Un servicio cobra $${2 * n + 4} de base y $${n + 2} por hora. Otro cobra $${4 * n + 6} de base y $${n} por hora. ¿A partir de cuántas horas enteras es más barato el segundo?`, n + 2, `Las tarifas se igualan con ${n + 1} horas. Después gana la de menor costo por hora.`],
  ],
  [
    (n) => [`Si f(x) = x² − ${n}x + 3, ¿cuánto vale f(${n + 2})?`, 2 * (n + 2) + 3, "Sustituye x por el valor dado en ambos términos y suma la constante."],
    (n) => [`Una progresión aritmética empieza en ${n + 2} y tiene diferencia ${n + 1}. ¿Cuál es su término número 12?`, n + 2 + 11 * (n + 1), "Suma 11 veces la diferencia al primer término."],
    (n) => [`Una pelota sigue la altura h(t) = −t² + ${2 * (n + 2)}t + 1. ¿Qué altura máxima, en metros, alcanza?`, (n + 2) ** 2 + 1, `La parábola abre hacia abajo y su máximo está en t = ${n + 2}. Evalúa h en ese instante.`],
  ],
  [
    (n) => {
      const opposite = n % 2 ? 3 : 4;
      return [`En un triángulo rectángulo, el cateto opuesto a un ángulo mide ${opposite * n} cm y la hipotenusa mide ${5 * n} cm. ¿Cuál es el seno en decimal?`,
        opposite / 5, "El seno es cateto opuesto dividido por hipotenusa."];
    },
    (n) => [`Si 2 elevado a (x − ${n}) es igual a ${2 ** (n + 2)}, ¿cuánto vale x?`, 2 * n + 2, `Escribe ${2 ** (n + 2)} como 2 elevado a ${n + 2} e iguala los exponentes.`],
    (n) => [`Una bolsa contiene ${n + 2} fichas verdes y ${n + 3} azules. Sacas dos sin devolver la primera. ¿En cuántos puntos porcentuales es más probable sacar verde y luego azul que sacar dos verdes? Redondea a un decimal.`,
      Number((100 * (n + 2) * 2 / ((2 * n + 5) * (2 * n + 4))).toFixed(1)),
      "Ambos casos empiezan con verde. Para el segundo sorteo quedan dos fichas azules más que verdes. Calcula los productos de probabilidades y resta los porcentajes."],
  ],
  [
    (n) => [`Sea f(x) = ${n + 1}x³ − 2x + 5. ¿Cuál es su derivada evaluada en x = 2?`, 12 * (n + 1) - 2, "Aplica la regla de la potencia y evalúa la derivada en x = 2."],
    (n) => [`Dispones de ${4 * (n + 5)} m de valla para un rectángulo. ¿Cuál es el área máxima que puedes encerrar, en m²?`, (n + 5) ** 2, "Con perímetro fijo, el área es cuadrática en un lado y su vértice ocurre cuando los lados son iguales."],
    (n) => [`Hay ${5 * (n + 2)} integrantes en teatro, ${3 * (n + 2)} en ajedrez y ${n + 1} en ambos. Si eliges entre quienes pertenecen al menos a un club, ¿qué porcentaje pertenece a ambos? Redondea a un decimal.`,
      Number((100 * (n + 1) / (8 * (n + 2) - (n + 1))).toFixed(1)),
      "Suma los tamaños de los dos clubes y resta la intersección para no contarla dos veces. Divide la intersección para ese total."],
  ],
];

export const courseMath = schoolCourses.flatMap((course, index) =>
  math[index].flatMap((make, level) =>
    Array.from({ length: 6 }, (_, n) => {
      const [prompt, answer, explanation] = make(n + 1);
      return [`mat-${course.id}-${level}-${n + 1}`, prompt, String(answer), "number", explanation, level, course.id];
    }),
  ),
);
