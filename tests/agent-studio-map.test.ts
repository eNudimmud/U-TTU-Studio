import test from "node:test";
import assert from "node:assert/strict";
import { studioProductionMap } from "../src/lib/agent/studio-map.ts";
import { studioActionRegistry } from "../src/lib/agent/registry.ts";
import { OUTILS } from "../src/lib/outils/catalogue.ts";
import { CATEGORIES } from "../src/lib/outils/categories.ts";
import { MONTAGE_CARD, optionTool, tasksFor } from "../src/lib/outils/tasks.ts";
import { DEFAULT_PREFS, filtreOutils } from "../src/lib/studio-prefs.ts";
import { STUDIO_PLACES, placeHref } from "../src/lib/studio-route.ts";

// The production plan plans only what the studio shows: the Tools page (same cards, same models,
// same filter) and the live places. Drift here means the plan would open a retired step.
for (const gpu of [false, true]) test(`agent map is the Tools page (${gpu ? "open weights" : "credits"} build)`, () => {
  const filtre = filtreOutils(DEFAULT_PREFS, false, gpu);
  const shown = [...new Set(tasksFor(filtre).flatMap(task => task.options.map(optionTool)))];
  const ops = studioProductionMap(filtre);
  assert.deepEqual(ops.filter(op => op.status === "ready").map(op => op.toolId), shown);
  for (const op of ops) assert.equal(op.place, "tools", op.id);
  for (const tool of OUTILS.filter(tool => !shown.includes(tool.id))) {
    const op = ops.find(item => item.id === `tool:${tool.id}`);
    assert.equal(op?.status, "disabled", tool.id);
    assert.equal(op?.quote, undefined, tool.id);
  }
  const registry = studioActionRegistry(filtre);
  for (const id of shown) assert.equal(registry.find(op => op.id === `tool:${id}`)?.href, `/studio#outils/${id}`, id);
});

test("native plan steps open live places only: Story, a Tools category or card, the Library", () => {
  const filtre = filtreOutils(DEFAULT_PREFS, false, false);
  const cards = new Set(tasksFor(filtre).flatMap(task => task.options.map(optionTool)));
  const live = new Set([...STUDIO_PLACES.map(place => placeHref(place)), ...CATEGORIES.map(id => `/studio#outils/${id}`), ...[...cards].map(id => `/studio#outils/${id}`)]);
  const natives = studioActionRegistry(filtre).filter(op => op.id.startsWith("local:"));
  for (const op of natives) {
    if (op.href) assert.ok(live.has(op.href), `${op.id} → ${op.href}`);
    assert.ok((STUDIO_PLACES as readonly string[]).includes(op.place), op.id);
  }
  assert.equal(natives.find(op => op.id === "local:montage")?.href, `/studio#outils/${MONTAGE_CARD}`);
  assert.equal(natives.find(op => op.id === "local:cast")?.place, "story");
  assert.equal(natives.find(op => op.id === "local:projects")?.href, placeHref("library"));
  assert.equal(studioActionRegistry(filtre).some(op => op.id.startsWith("gesture:")), false);
});
