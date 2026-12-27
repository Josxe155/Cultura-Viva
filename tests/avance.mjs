import assert from "node:assert/strict";
import { earned, summary } from "../public/js/logros.mjs";
import {
  dia,
  lunes,
  actividad,
  rachas,
  valorRacha,
} from "../public/js/avance.mjs";
const monday = dia(Date.parse("2026-06-01T05:00:00Z"));
assert.equal(lunes(monday), monday);
assert.equal(dia(Date.parse("2026-06-01T04:59:59Z")), monday - 1);
let p = { resueltos: [], saldo: 0 };
p = actividad(p, "uno", "a", monday);
assert.equal(actividad(p, "uno", "a", monday), p);
p = actividad(p, "uno", "a", monday + 1);
assert.equal(rachas(p, monday + 1).actual, 2);
assert.equal(p.saldo, 5);
assert.equal(rachas(p, monday + 3).recuperar, true);
p.puentes = [monday + 2];
p = actividad(p, "dos", "a", monday + 3);
assert.equal(rachas(p, monday + 3).actual, 4);
assert.equal(rachas(p, monday + 3).quedan, 2);
assert.equal(valorRacha(4, { [monday + 3]: true }, monday + 3), 4 * 1.005);
p = actividad(p, "tres", "b", monday + 7);
assert.equal(p.semanal, 5);
assert.equal(p.saldo, 15);
assert.equal(rachas(p, monday + 7).actual, 1);

const today = dia();
const progress = {
  titulo: 3, semana: lunes(today), semanal: 25, resueltos: ["a","b","c","d","e"],
  historial: [2, 1, 0].map(offset => ({ dia: today - offset })),
};
const card = summary(progress, false, 0, {
  keys: ["uniforme"], extra: { temas: { uniforme: true }, jardin: { cesta: 11 } },
});
assert.equal(card.racha, 3);
assert.equal(card.vigencia, today + 1);
assert.equal(card.titulo, 3);
assert.deepEqual(Object.keys(card).sort(), ["insignias", "racha", "titulo", "vigencia"]);
assert.deepEqual(earned({ ...card, semana: progress.semana }).map(b => b[3]),
  ["Primer acierto", "En marcha", "Impulso", "Temas al día", "Floración"]);
assert.equal(earned({ ...card, semana: progress.semana - 7 }).length, 4);
assert.deepEqual(summary(progress, false, card.insignias), card);
