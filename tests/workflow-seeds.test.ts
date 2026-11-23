import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ApiGraph } from "../src/lib/render/take-graph.ts";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { freshSeeds, KEPT_SEED_NODES } from "../src/lib/workflow-import/submit.ts";

const nodes = JSON.parse(readFileSync("src/lib/workflow-import/comfy-nodes.json", "utf8")).nodes as Record<string, { inputs: { name: string; controlAfter?: boolean }[] }>;
const graphOf = (item: { group: string; id: string }): ApiGraph => JSON.parse(readFileSync(join("src/workflows", item.group, item.id, "graph.api.json"), "utf8"));

test("two runs of an imported tool never send the same seed (no result paid twice)", () => {
  let n = 0;
  const draw = () => 1000 + (n++);
  const graph: ApiGraph = {
    a: { class_type: "GeminiImage2Node", inputs: { seed: 42, prompt: "x" } },
    b: { class_type: "SamplerCustom", inputs: { noise_seed: 42 } },
    c: { class_type: "Kling4ImageToVideoNode", inputs: { "model.seed": 7, image: ["a", 0] } },
    d: { class_type: "HeyGenVoiceCloneNode", inputs: { seed: 42 } },
  };
  const first = freshSeeds(structuredClone(graph), draw);
  const second = freshSeeds(structuredClone(graph), draw);
  // Nodes that shared one seed still share one; a linked input is never touched.
  assert.equal(first.a.inputs.seed, first.b.inputs.noise_seed);
  assert.notEqual(first.a.inputs.seed, first.c.inputs["model.seed"]);
  assert.notEqual(first.a.inputs.seed, second.a.inputs.seed);
  assert.deepEqual(first.c.inputs.image, ["a", 0]);
  // A voice clone keeps its seed: it is a setting there.
  assert.equal(first.d.inputs.seed, 42);
});

test("only nodes without « control after generate » in ComfyUI keep their seed", () => {
  for (const name of KEPT_SEED_NODES) {
    const seed = nodes[name]?.inputs.find(input => input.name === "seed");
    assert.ok(seed, name);
    assert.notEqual(seed.controlAfter, true, name);
  }
  // Every literal seed of the catalogue is either redrawn (ComfyUI randomises it) or explicitly kept.
  for (const item of WORKFLOWS) {
    const graph = graphOf(item);
    for (const node of Object.values(graph)) {
      for (const [key, value] of Object.entries(node.inputs ?? {})) {
        if (!/seed$/i.test(key) || typeof value !== "number") continue;
        const spec = nodes[node.class_type]?.inputs.find(input => input.name === key);
        if (KEPT_SEED_NODES.has(node.class_type)) continue;
        // Dynamic combo seeds (`model.seed`) have no line in comfy-nodes.json: redrawn like the others.
        assert.ok(!spec || spec.controlAfter === true, `${item.id} ${node.class_type}.${key}`);
      }
    }
  }
});
