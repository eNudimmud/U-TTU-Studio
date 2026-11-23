import test from "node:test";
import assert from "node:assert/strict";
import { changeLine, diffGaps, diffNodes, lostInputs, nodesNote } from "../src/lib/workflow-import/nodes-diff.ts";
import type { NodeCatalog } from "../src/lib/workflow-import/ui-to-api.ts";

const catalog = (nodes: NodeCatalog["nodes"]): NodeCatalog => ({ nodes } as NodeCatalog);
const widget = (name: string, optional = false) => ({ kind: "widget" as const, name, optional });

test("a release: classes added and removed, inputs added and removed, required ones marked", () => {
  const before = catalog({ Old: { pack: "core", inputs: [] }, Same: { pack: "core", inputs: [widget("a")] }, Grows: { pack: "api", inputs: [widget("seed"), widget("x")] } });
  const after = catalog({ Same: { pack: "core", inputs: [widget("a")] }, Grows: { pack: "api", inputs: [widget("seed"), widget("model", true), widget("size")] }, Fresh: { pack: "api", inputs: [] } });
  const diff = diffNodes(before, after);
  assert.deepEqual(diff, { added: ["Fresh"], removed: ["Old"], changed: [{ name: "Grows", plus: ["model", "size (obligatoire)"], minus: ["x (obligatoire)"] }] });
  assert.equal(changeLine(diff.changed[0]), "Grows: +model, +size (obligatoire), -x (obligatoire)");
  // Only classes an imported graph uses, and only when they lose something, stop the refresh.
  assert.deepEqual(lostInputs(diff, new Set(["Grows", "Old"])), ["Old: classe retirée", "Grows: +model, +size (obligatoire), -x (obligatoire)"]);
  assert.deepEqual(lostInputs(diff, new Set(["Same", "Fresh"])), []);
});

test("dynamic-combo children count: an option that loses its inputs is a loss, summarised past six", () => {
  const child = (names: string[]) => names.map(name => widget(name));
  const before = catalog({ Seedream: { pack: "api", inputs: [{ kind: "dynamic", name: "model", optional: false, children: { lite: child(["width", "height", "size_preset", "max_images"]), pro: child(["width", "height", "size_preset"]) } }] } });
  const after = catalog({ Seedream: { pack: "api", inputs: [{ kind: "dynamic", name: "model", optional: false, children: { lite: [], pro: [] } }] } });
  const diff = diffNodes(before, after);
  assert.equal(diff.changed[0].minus.length, 7);
  assert.equal(changeLine(diff.changed[0]), "Seedream: 0 entrée(s) ajoutée(s), 7 perdue(s) (ex. -model[lite].height (obligatoire), -model[lite].max_images (obligatoire), -model[lite].size_preset (obligatoire))");
  assert.equal(lostInputs(diff, new Set(["Seedream"])).length, 1);
});

test("gaps: a card whose graph gains a gap is reported broken, one with no gap left is reported fixed", () => {
  const gaps = diffGaps({ a: [], b: ["unknown:X"], c: ["missing:1.image"], d: [] }, { a: ["missing:3.size"], b: [], c: ["missing:1.image"], d: [], e: [] });
  assert.deepEqual(gaps, { broken: [{ id: "a", gaps: ["missing:3.size"] }], fixed: ["b"] });
  const note = nodesNote("258f880d0c026bfc", "a277b5bf213e8a44", { added: ["Fresh"], removed: [], changed: [] }, gaps);
  assert.match(note, /^# Nœuds ComfyUI : 258f880 → a277b5b/);
  assert.match(note, /- Classes nouvelles : 1\n  - Fresh/);
  assert.match(note, /- Classes retirées : 0\n  - aucun/);
  assert.match(note, /- Cartes qui perdent leur graphe \(nouveau trou\) : 1\n  - a : missing:3\.size/);
  assert.match(note, /- Cartes réparées \(plus aucun trou\) : 1\n  - b/);
});
