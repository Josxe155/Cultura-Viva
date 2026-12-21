export const dia = (time = Date.now()) =>
  Math.floor((time - 18000000) / 86400000);
export const lunes = (d) => d - ((d + 3) % 7);
export const moneda =
  '<img class="moneda" src="/assets/viva.svg" alt="" width="26" height="26">';
export const precios = {
  terreno: 15,
  azada: 5,
  girasol: 5,
  manzano: 10,
  naranjo: 10,
  fuente: 15,
  limonero: 10, cerezo: 15, ciruelo: 15, peral: 10,
  tulipan: 5, margarita: 5, amapola: 5, hortensia: 10,
  farol: 10, estanque: 20, refugio: 25, colmena: 20,
};
export function actividad(prev, id, answer, d = dia()) {
  const nuevo = !prev.resueltos.includes(id);
  const semana = lunes(d);
  const historial = prev.historial || [];
  if (!nuevo && historial.at(-1)?.dia === d) return prev;
  return {
    ...prev,
    ejercicio: id,
    respuesta: answer,
    saldo: prev.saldo + (nuevo ? 5 : 0),
    resueltos: nuevo ? [...prev.resueltos, id] : prev.resueltos,
    historial: [...historial.slice(-399), { dia: d, id }],
    semana,
    semanal: (prev.semana === semana ? prev.semanal : 0) + (nuevo ? 5 : 0),
  };
}
export function valorRacha(actual, diasConBonus, hoy = dia()) {
  const boosts = Object.keys(diasConBonus || {}).filter(
    (key) => Number(key) <= hoy && Number(key) > hoy - actual,
  ).length;
  return actual * (1 + 0.005 * boosts);
}
export function rachas(data, hoy = dia()) {
  const dias = new Set([
    ...(data.historial || []).map((x) => x.dia),
    ...(data.puentes || []),
  ]);
  const fin = dias.has(hoy) ? hoy : hoy - 1;
  let actual = 0,
    mejor = 0,
    serie = 0,
    anterior;
  for (const d of [...dias].sort((a, b) => a - b)) {
    serie = anterior === d - 1 ? serie + 1 : 1;
    mejor = Math.max(mejor, serie);
    anterior = d;
  }
  while (dias.has(fin - actual)) actual++;
  const quedan = 3 - (data.puentes?.length || 0);
  return {
    actual,
    mejor,
    quedan,
    recuperar: quedan > 0 && !dias.has(hoy - 1) && dias.has(hoy - 2),
  };
}
