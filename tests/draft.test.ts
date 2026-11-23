import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { draftManifest, manifestSource, type ApiGraph } from "../src/lib/workflow-import/draft.ts";
import { defineWorkflow } from "../src/lib/workflow-import/schema.ts";
import type { NodeCatalog } from "../src/lib/workflow-import/ui-to-api.ts";
import type { TemplateRecord } from "../src/lib/workflow-import/upstream.ts";

const root = join(import.meta.dirname, "..");
const catalog = JSON.parse(readFileSync(join(root, "src/lib/workflow-import/comfy-nodes.json"), "utf8")) as NodeCatalog;
const record = (name: string, extra: Partial<TemplateRecord> = {}): TemplateRecord => ({
  name, title: "Bria: FIBO 2.0 Text to Image", category: "", date: null, models: ["BRIA FIBO 2.0"], tags: [], openSource: false,
  requiresCustomNodes: [], inputs: [], usage: null, minComfyUIVersion: null, fileSha: null, ...extra,
});
const graphOf = (item: (typeof WORKFLOWS)[number]) => JSON.parse(readFileSync(join(root, "src/workflows", item.group, item.id, "graph.api.json"), "utf8")) as ApiGraph;
const fileSlots = (slots: { node: string; input: string }[] = []) => slots.filter(slot => ["image", "file", "audio", "model_file"].includes(slot.input)).map(slot => `${slot.node}.${slot.input}`).sort();

test("on the 81+ graphs already imported, the draft finds the same billing and the same file slots as the hand-written manifests", () => {
  let output = 0;
  for (const item of WORKFLOWS) {
    const { manifest } = draftManifest({ template: record(item.template), graph: graphOf(item), catalog, group: item.group, id: item.id, rank: item.rank });
    assert.equal(manifest.billing === "gpu", item.billing === "gpu", `${item.id} billing`);
    assert.deepEqual(fileSlots(manifest.slots), fileSlots(item.slots), `${item.id} file slots`);
    if (manifest.output === item.output) output += 1;
  }
  // One sheet graph saves frames and a video: the draft picks the video, the hand manifest the image.
  assert.ok(output >= WORKFLOWS.length - 1, `${output}/${WORKFLOWS.length} outputs`);
});

test("a text-to-image partner graph: one prompt « Ce qu'on voit », partner billing, price closed until a free estimate", () => {
  const graph: ApiGraph = {
    "1": { class_type: "IdeogramTextToImageApi", inputs: { model: "ideogram-4.6", "model.prompt": "a sample", "model.seed": 1 } },
    "2": { class_type: "SaveImage", inputs: { images: ["1", 0], filename_prefix: "x" } },
  };
  const { manifest, review } = draftManifest({ template: record("api_t2i"), graph, catalog, group: "edit", id: "new-image", rank: 82 });
  assert.equal(manifest.billing, "partner");
  assert.deepEqual(manifest.partnerNodes, ["IdeogramTextToImageApi"]);
  assert.equal(manifest.output, "image");
  assert.deepEqual(manifest.slots, [{ key: "change", node: "1", input: "model.prompt" }]);
  assert.equal(manifest.inputs[0].label.fr, "Ce qu'on voit");
  assert.deepEqual(manifest.price, { source: "unavailable" });
  assert.equal(manifest.thumbnailPlaceholder, true);
  assert.ok(review.some(line => /à traduire et relire/.test(line)));
  assert.ok(review.some(line => /jobs\.ts/.test(line)) && review.some(line => /RUNNABLE ou CLOSED/.test(line)));
  const priced = draftManifest({ template: record("api_t2i"), graph, catalog, group: "edit", id: "new-image", rank: 82, estimate: 12 });
  assert.deepEqual(priced.manifest.price, { source: "estimate_credits", unit: "run", credits: 12 });
  assert.ok(priced.review.some(line => line === "prix : ≈ 12 crédits estimés (estimation catalogue, pas une mesure)"));
});

test("two pictures and a video: numbered keys and labels, the prompt is « Ce qui change »; unknown nodes and custom nodes are flagged", () => {
  const graph: ApiGraph = {
    "3": { class_type: "LoadImage", inputs: { image: "a.png" } },
    "4": { class_type: "LoadImage", inputs: { image: "b.png" } },
    "5": { class_type: "LoadVideo", inputs: { file: "c.mp4" } },
    "9": { class_type: "NotARealNode", inputs: { prompt: "sample" } },
    "10": { class_type: "SaveVideo", inputs: { video: ["9", 0] } },
  };
  const { manifest, review } = draftManifest({ template: record("t", { requiresCustomNodes: ["comfyui-x"] }), graph, catalog, group: "video", id: "two-pictures", rank: 9 });
  assert.deepEqual(manifest.inputs.map(item => [item.key, item.label.fr]), [["picture", "Image"], ["picture2", "Image 2"], ["clip", "Plan"], ["change", "Ce qui change"]]);
  assert.deepEqual(manifest.slots, [{ key: "picture", node: "3", input: "image" }, { key: "picture2", node: "4", input: "image" }, { key: "clip", node: "5", input: "file" }, { key: "change", node: "9", input: "prompt" }]);
  assert.equal(manifest.billing, "gpu");
  assert.equal(manifest.output, "video");
  assert.deepEqual(manifest.customNodes, ["comfyui-x"]);
  assert.ok(review.some(line => /NotARealNode/.test(line)));
  assert.ok(review.some(line => /comfyui-x/.test(line)));
  assert.throws(() => draftManifest({ template: record("t"), graph: { "1": { class_type: "SaveImage", inputs: {} } }, catalog, group: "edit", id: "x", rank: 1 }), /nothing for the card to ask/);
  assert.throws(() => draftManifest({ template: record("t"), graph: { "1": { class_type: "LoadImage", inputs: { image: "" } } }, catalog, group: "edit", id: "x", rank: 1 }), /output is unknown/);
});

test("the written manifest.ts lists what to read on top and parses back to the same manifest", () => {
  const item = WORKFLOWS.find(entry => entry.id === "ideogram-edit")!;
  const draft = draftManifest({ template: record(item.template), graph: graphOf(item), catalog, group: item.group, id: "ideogram-edit-draft", rank: 82 });
  const source = manifestSource(draft);
  assert.match(source, /^\/\/ Brouillon généré par l'atelier d'import \(B3\) : à relire avant toute PR\.\n\/\/   - /);
  assert.match(source, /import \{ defineWorkflow \} from "\.\.\/\.\.\/\.\.\/lib\/workflow-import\/schema\.ts";/);
  const json = source.slice(source.indexOf("defineWorkflow({") + "defineWorkflow(".length, source.lastIndexOf(");"));
  assert.deepEqual(defineWorkflow(JSON.parse(json)), draft.manifest);
  assert.deepEqual(draft.manifest.slots?.find(slot => slot.key === "change"), { key: "change", node: "3", input: "high_level_description" });
});
