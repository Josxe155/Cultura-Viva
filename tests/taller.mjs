import assert from "node:assert/strict";
import { recipes, harvestPlan, craft, earnings } from "../public/js/taller.mjs";
assert.equal(recipes.length, 6);
for (const recipe of recipes) {
  const map = { cesta: 21, vendidas: 17, rutas: 4, ampliacion: 9, 0: "brote" };
  const ingredients = Object.entries(recipe.ingredients).flatMap(([key, n]) => Array(n).fill(key));
  ingredients.forEach((key, i) => (map[47 - i] = key));
  const before = structuredClone(map);
  const plan = harvestPlan(map, recipe);
  assert.ok(plan.complete);
  assert.equal(craft(map, recipe), map);
  assert.equal(map.cesta - map.vendidas, 4);
  assert.equal(map.rutas, 4);
  assert.equal(map[0], "brote");
  assert.equal(earnings(map) + 2 * (map.vendidas - before.vendidas), plan.value);
  const after = structuredClone(map);
  assert.equal(craft(map, recipe), undefined);
  assert.deepEqual(map, after);
  before[47] = "surco";
  assert.equal(harvestPlan(before, recipe).complete, false);
  assert.equal(craft(before, recipe), undefined);
  assert.equal(earnings(before), 0);
}
