import { dia, lunes, rachas, valorRacha } from "./avance.mjs";
export const temas = [
  "estilo",
  "uniforme",
  "convivencia",
  "valores",
  "festividades",
  "navidad",
  "reciclaje",
  "areas",
  "embarazo",
  "invierno",
  "pirotecnia",
  "recursos",
  "bienestar",
];

// El orden define los bits del resumen público. Añadir insignias al final.
export function aulaBadges(p, r, week, done, required) {
  return [
    [p.resueltos?.length || 0, 1, "⭐", "Primer acierto", "acierto"],
    [r.mejor, 3, "🔥", "En marcha", "días seguidos"],
    [r.mejor, 7, "🏅", "Semana perfecta", "días seguidos"],
    [p.compras?.includes("terreno") ? 1 : 0, 1, "🌱", "Jardín propio", "terreno"],
    [week / 5, 5, "🚀", "Impulso", "aciertos esta semana"],
    ...[
      [10, "🎯", "Buena puntería"],
      [25, "📖", "Lector constante"],
      [50, "🧠", "Mente curiosa"],
      [100, "💯", "Centenario"],
      [200, "🔭", "Gran explorador"],
      [300, "🎓", "Academia Viva"],
    ].map(([goal, icon, label]) => [p.resueltos?.length || 0, goal, icon, label, "aciertos"]),
    [r.mejor, 14, "☀️", "Dos semanas", "días seguidos"],
    [r.mejor, 30, "🌙", "Un mes de práctica", "días seguidos"],
    [week / 5, 15, "⚡", "Semana intensa", "aciertos esta semana"],
    [p.rango || 0, 5, "🎖️", "Coleccionista", "niveles de título"],
    [p.rango || 0, 15, "💎", "Prisma", "niveles de título"],
    [done, required, "🏆", "Curso completo", "ejercicios"],
  ];
}
export function extraBadges(extra, read, count) {
  return [
    [read, 5, "🧭", "En ruta"],
    [read, count, "📚", "Temas al día"],
    [extra.compromiso ? 1 : 0, 1, "🤝", "Mi palabra"],
    [extra.jardin?.cesta || 0, 10, "🌻", "Floración"],
    [extra.jardin?.cesta || 0, 50, "🍓", "Gran cosecha"],
    [extra.jardin?.ampliacion || 0, 6, "🏡", "Valle completo"],
  ];
}
const catalog = [...aulaBadges({}, {}, 0, 0, 1), ...extraBadges({}, 0, 1), [0, 16, "🌿", "Constancia"]];
export function earned(data) {
  return catalog.filter((_, i) => {
    if ((i === 4 || i === 13) && data.semana !== lunes(dia())) return false;
    if (i === 23 && data.vigencia < dia()) return false;
    return (data.insignias ?? (data.total > 0 ? 1 : 0)) & (1 << i);
  });
}
export function summary(p, complete, previous = 0, context) {
  const today = dia(),
    r = rachas(p, today);
  const week = p.semana === lunes(today) ? p.semanal : 0;
  const activeToday = p.historial?.some((h) => h.dia === today);
  const values = aulaBadges(p, r, week, Number(complete), 1);
  if (context) {
    const { extra, keys, boosts } = context;
    values.push(...extraBadges(extra, keys.filter((k) => extra.temas?.[k]).length, keys.length), [
      valorRacha(r.actual, boosts, today),
      16,
    ]);
  }
  const mask = values.reduce((mask, [n, goal], i) => (n >= goal ? mask | (1 << i) : mask), 0);
  return {
    titulo: p.titulo || 0,
    racha: r.actual,
    vigencia: r.actual ? today + Number(!!activeToday) : 0,
    insignias: mask | (context ? 0 : previous & 0xfe0000),
  };
}
