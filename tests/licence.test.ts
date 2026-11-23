import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { PARTNER_LICENCE, routerTwins, templateLicence } from "../src/lib/workflow-import/licence.ts";
import { candidatesFromDiff, ficheMarkdown, EMPTY_REGISTER } from "../src/lib/workflow-import/validation.ts";
import type { UpstreamSnapshot } from "../src/lib/workflow-import/upstream.ts";

const root = join(import.meta.dirname, "..");
const snapshot = JSON.parse(readFileSync(join(root, "src/lib/workflow-import/upstream/snapshot.json"), "utf8")) as UpstreamSnapshot;
const routerIds = snapshot.router.map(item => item.id);
const catalog = JSON.parse(readFileSync(join(root, "src/lib/workflow-import/comfy-nodes.json"), "utf8")) as { nodes: Record<string, { pack: string }> };
const apiClasses = new Set(Object.entries(catalog.nodes).filter(([, spec]) => spec.pack === "api").map(([type]) => type));

test("Router twins on the 22.11 record: same provider, the closest id first, nothing for a template without a model word", () => {
  assert.equal(routerTwins("api_veed_clean_audio", routerIds)[0], "veed/clean-audio");
  assert.equal(routerTwins("api_veed_clean_audio_video", routerIds)[0], "veed/clean-audio-video");
  assert.equal(routerTwins("api_pika_h3_flex_t2v", routerIds)[0], "pika/pika-h3-flex-text-to-video");
  assert.equal(routerTwins("api_bria_product_holding", routerIds)[0], "bria/image-edit-product-holding");
  assert.equal(routerTwins("api_ideogram_v4_6_t2i", routerIds)[0], "ideogram/ideogram-4-6");
  assert.deepEqual(routerTwins("api_veed_t2v", routerIds), []);
  assert.deepEqual(routerTwins("image_moss_image_t2i", routerIds), []);
  assert.deepEqual(routerTwins("api_nobody_clean_audio", routerIds), []);
});

test("licence of the 81 imported graphs: every credits graph says partner terms; open weights come only from the checked table", () => {
  for (const item of WORKFLOWS) {
    const graph = JSON.parse(readFileSync(join(root, "src/workflows", item.group, item.id, "graph.api.json"), "utf8"));
    const line = templateLicence({ openSource: null }, graph, apiClasses);
    assert.ok(line, item.id);
    if (item.billing !== "gpu") assert.ok(line.includes(PARTNER_LICENCE), `${item.id}: ${line}`);
    else assert.match(line, /poids ouverts|à lire|restreinte/, item.id);
  }
});

test("licence without a graph: the index says partner or open weights; a restricted model file is named", () => {
  assert.equal(templateLicence({ openSource: false }), PARTNER_LICENCE);
  assert.equal(templateLicence({ openSource: true }), "poids ouverts : licence à lire");
  assert.equal(templateLicence({ openSource: null }), null);
  const graph = { "1": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: "hunyuan3d-dit-v2.safetensors" } } };
  assert.match(templateLicence({ openSource: true }, graph)!, /^restreinte : hunyuan3d-dit-v2\.safetensors/);
  const open = { "1": { class_type: "UNETLoader", inputs: { unet_name: "wan2.2_i2v_14B.safetensors" } }, "2": { class_type: "CLIPLoader", inputs: { clip_name: "mystery.safetensors" } } };
  assert.equal(templateLicence({ openSource: true }, open), "poids ouverts : Apache-2.0 — à lire : mystery.safetensors");
});

test("the sheet shows the twin and the partner licence for a new partner template", () => {
  const after = { ...snapshot, templates: snapshot.templates.filter(item => item.name === "api_veed_clean_audio") };
  const before = { ...snapshot, templates: [] };
  const diff = { from: "a", to: "b", comfyui: [], templates: { added: after.templates, changed: [], removed: [] }, router: { added: [], changed: [], removed: [] } };
  assert.equal(before.templates.length, 0);
  const [candidate] = candidatesFromDiff(diff, routerIds);
  assert.equal(candidate.twin, "veed/clean-audio");
  assert.equal(candidate.licence, PARTNER_LICENCE);
  const md = ficheMarkdown("2026-11-23", [{ ...candidate, job: "option de « Nettoyer le son »", why: "essai" }], EMPTY_REGISTER);
  assert.match(md, /- Jumeau Router : `veed\/clean-audio` \(même modèle probable en crédits seuls, à vérifier\)/);
});
