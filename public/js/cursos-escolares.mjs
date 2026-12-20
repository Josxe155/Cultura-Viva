export const schoolCourses = [
  { id: "octavo", name: "Octavo", math: "Enteros, fracciones y áreas" },
  { id: "noveno", name: "Noveno", math: "Potencias, porcentajes y ecuaciones" },
  { id: "decimo", name: "Décimo", math: "Pitágoras, sistemas y funciones lineales" },
  { id: "primero-bgu", name: "Primero de Bachillerato", math: "Funciones, progresiones y cuadráticas" },
  { id: "segundo-bgu", name: "Segundo de Bachillerato", math: "Trigonometría, logaritmos y probabilidad" },
  { id: "tercero-bgu", name: "Tercero de Bachillerato", math: "Derivadas, optimización y probabilidad aplicada" },
];

export const primaryGrades = ["Primero", "Segundo", "Tercero", "Cuarto", "Quinto", "Sexto", "Séptimo"];
export const allGrades = [...primaryGrades, ...schoolCourses.map(({ name }) => name)];

// Inicio general de Costa–Galápagos. Sustituir la estimación al publicarse cada calendario.
const mayStarts = { 2025: 5, 2026: 4 };
export function coastalYear(date) {
  // Ecuador continental usa UTC-5 todo el año.
  const local = new Date(date.getTime() - 5 * 3600000);
  const year = local.getUTCFullYear();
  const mayDay = new Date(Date.UTC(year, 4, 1)).getUTCDay();
  const day = mayStarts[year] ?? 1 + (8 - mayDay) % 7;
  return local.getTime() >= Date.UTC(year, 4, day) ? year : year - 1;
}

function elapsedCycles(record, now) {
  const start = record.edadRegistradaEn;
  if (!start) return 0;
  const registered = start.toDate?.() ?? new Date(start);
  return Math.max(0, coastalYear(now) - coastalYear(registered));
}

const eighthGradeAge = 13;
const graduationAge = eighthGradeAge + schoolCourses.length;

export function canChooseCareer(record, now = new Date()) {
  if (record?.rol !== "estudiante") return false;
  return currentGrade(record, now)?.endsWith("Bachillerato") ||
    (!!record.edadRegistradaEn && record.edadInicial + elapsedCycles(record, now) >= graduationAge);
}

export function currentGrade(record, now = new Date()) {
  if (record?.rol !== "estudiante") return undefined;

  const initial = allGrades.indexOf(record.curso);
  if (initial < 0) return null;
  const start = record.edadRegistradaEn;
  const cycles = elapsedCycles(record, now);
  if (start && record.edadInicial + cycles >= graduationAge) return null;
  // Si falta edad, espera hasta alcanzar la del curso elegido antes de avanzar.
  const minimumAge = eighthGradeAge + initial - primaryGrades.length;
  const delay = start ? Math.max(0, minimumAge - record.edadInicial) : 0;
  if (cycles < delay) return null;
  const index = initial + cycles - delay;
  if (index < primaryGrades.length || index >= allGrades.length) return null;
  return allGrades[index];
}
