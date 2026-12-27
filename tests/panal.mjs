import assert from "node:assert/strict";
import { routes, puzzle, finish, visit, unlocked } from "../public/js/panal.mjs";
const farm = { 0: "fuente", 1: "fresa2", cesta: 60, pedidos: 5, ampliacion: 3 };
assert.equal(finish(farm, 1), undefined);
for (const [index, [, amount, deliveries]] of routes.entries()) {
  const board = puzzle(index),
    trail = [board.path[0]];
  assert.equal(unlocked({ cesta: amount, pedidos: deliveries }, index), true);
  if (amount) assert.equal(unlocked({ cesta: amount - 1, pedidos: deliveries }, index), false);
  if (deliveries) assert.equal(unlocked({ cesta: amount, pedidos: deliveries - 1 }, index), false);
  assert.ok(visit(board, trail, board.rocks[0]));
  assert.ok(visit(board, trail, board.path.at(-1)));
  for (const i of board.path.slice(1)) assert.equal(visit(board, trail, i), "");
  assert.deepEqual(trail, board.path);
  assert.equal(finish(farm, index).rutas, index + 1);
  assert.equal(finish(farm, index), undefined);
}
assert.deepEqual(farm, { 0: "fuente", 1: "fresa2", cesta: 60, pedidos: 5, ampliacion: 3, rutas: 6 });
console.log("Seis rutas resueltas, desbloqueos y premios únicos comprobados");
