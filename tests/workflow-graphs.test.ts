import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ApiGraph } from "../src/lib/render/take-graph.ts";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { GRAPH_GAPS } from "../src/lib/workflow-import/gaps.gen.ts";
import { blockReason } from "../src/lib/workflow-import/registry.ts";
import { selectDefault, type WorkflowManifest } from "../src/lib/workflow-import/schema.ts";
import { freshSeeds, patchGraph, submitImported } from "../src/lib/workflow-import/submit.ts";
import { inspect, type NodeCatalog } from "../src/lib/workflow-import/ui-to-api.ts";

const root = join(import.meta.dirname, "..");
const catalog = JSON.parse(readFileSync(join(root, "src/lib/workflow-import/comfy-nodes.json"), "utf8")) as NodeCatalog;

/** Priced, no custom nodes, graph complete, every required file and text placed. */
const RUNNABLE = [
  "kling4-image-edit",
  "ideogram46-precise-edit",
  "ideogram46-image",
  "wan3-i2v",
  "wan3-reference-video",
  "h3-max-recast",
  "seedance-character-swap",
  "turnaround-sheet",
  "kling4-video-edit",
  "storyboard-to-video",
  "tripo-p2-multiview",
  "meshy-smart-topology",
  "patina-material",
  "seedream-layers",
  "drama3-directed",
  "game-art-sprite",
  "kling-motion-control",
  "seedance-video-edit",
  "beeble-switchx",
  "h3-camera-orbit",
  "sonilo-song",
  "contact-sheet",
  "veed-fabric",
  "kling4-reference-video",
  "fish-voice-clone",
  "eleven-speech-to-speech",
  "color-line-art",
  "magnific-skin",
  "contact-step-1",
  "outfit-combine",
  "topaz-starlight",
  "magnific-upscale",
  "flux3-regions",
  "ideogram-edit",
  "topaz-astra",
  "magnific-relight",
  "beeble-image-edit",
  "ltx-hdr",
  "tripo-31-multiview",
  "patina-image-material",
  "patina-pbr",
  "patina-extract",
  "rodin-3d",
  "meshy-text-topology",
  "tripo-sheet-3d",
  "product-swap",
  "exploded-view",
  "product-in-hand",
  "runway-aleph",
  "h3-reframe",
  "seedance-i2v",
  "kling4-i2v",
  "kling-omni-edit",
  "seedance-extend",
  "omni-flash-edit",
  "heygen-talking-photo",
  "h3-lipsync",
  "sync-talking-image",
  "ltx-reframe",
  "drama3-dialogue",
  "seed-audio-image",
  "heygen-translate",
  "heygen-voice",
  "seed-audio-text",
  "seed-audio-clip",
  "veed-clean-audio",
  "eleven-isolate",
  "veed-clean-video",
  "script-to-shots",
  "seedance-prompt-video",
  "kling-contact-shots",
  "thumbnail",
] as const;

const CLOSED: Record<string, "custom-nodes" | "subscription" | "no-quote" | "unwired"> = {
  "sprite-sheet": "custom-nodes",
  "sprite-sheet-animated": "custom-nodes",
  "hunyuan-retopo-uv": "unwired",
  "consistent-shots": "custom-nodes",
  "iso-miniatures": "custom-nodes",
  "aspect-extend": "custom-nodes",
  "scail2-replacement": "subscription",
  "hunyuan-smart-topology": "unwired",
  "sofa-swap": "no-quote",
};

function stored(item: WorkflowManifest): ApiGraph {
  return JSON.parse(readFileSync(join(root, "src/workflows", item.group, item.id, "graph.api.json"), "utf8")) as ApiGraph;
}

function filled(manifest: WorkflowManifest): { values: Record<string, unknown>; files: Record<string, string[]> } {
  const values: Record<string, unknown> = {};
  const files: Record<string, string[]> = {};
  for (const input of manifest.inputs) {
    const group = (manifest.slots ?? []).filter(slot => slot.key === input.key);
    if (input.kind === "file") {
      files[input.key] = group.map((_, index) => `${input.key}-${index}.bin`);
      continue;
    }
    if (input.kind === "number") values[input.key] = input.defaultValue;
    else if (input.kind === "select") values[input.key] = selectDefault(input);
    else if ((input.kind === "text" || input.kind === "textarea") && input.required) values[input.key] = "keep the lamp";
  }
  return { values, files };
}

test("each converted graph is core or comfy_api_nodes, or the gap is recorded", () => {
  assert.equal(Object.keys(GRAPH_GAPS).length, WORKFLOWS.length);
  for (const item of WORKFLOWS) {
    const graph = stored(item);
    const check = inspect(graph, catalog);
    const gaps = [...check.unknown.map(name => `unknown:${name}`), ...check.missing.map(name => `missing:${name}`)];
    assert.deepEqual(gaps, [...(GRAPH_GAPS[item.id] ?? [])], item.id);
    for (const node of Object.values(graph)) {
      const spec = catalog.nodes[node.class_type];
      if (!spec) continue;
      assert.ok(spec.pack === "core" || spec.pack === "api", `${item.id} ${node.class_type}`);
    }
  }
  assert.deepEqual(GRAPH_GAPS["hunyuan-retopo-uv"], ["missing:265.image"]);
  const eleven = WORKFLOWS.find(item => item.id === "eleven-speech-to-speech");
  assert.equal(eleven?.slots?.some(slot => slot.key === "target" && slot.node === "219" && slot.input === "voice"), true);
});

test("Run posts the patched graph once for a runnable tool and never for a closed one", async () => {
  assert.equal(RUNNABLE.length + Object.keys(CLOSED).length, WORKFLOWS.length);
  for (const item of WORKFLOWS) {
    const { values, files } = filled(item);
    let calls = 0;
    let seen: ApiGraph | null = null;
    const client = {
      async submit(graph: ApiGraph) {
        calls += 1;
        seen = graph;
        return "job-1";
      },
    };
    const held = await submitImported({
      manifest: item,
      values,
      files,
      confirmed: false,
      consent: true,
      graph: stored(item),
      client,
      openWeightsMode: false,
    });
    assert.equal(calls, 0, item.id);
    if ((RUNNABLE as readonly string[]).includes(item.id)) {
      assert.equal(held.ok === false && held.code, "confirm", item.id);
      assert.equal(blockReason(item), null, item.id);
      assert.deepEqual(GRAPH_GAPS[item.id], [], item.id);
      const sent = await submitImported({
        manifest: item,
        values,
        files,
        confirmed: true,
        consent: true,
        graph: stored(item),
        client,
        openWeightsMode: false,
      });
      assert.equal(sent.ok, true, item.id);
      assert.equal(calls, 1, item.id);
      // Seeds are a fresh draw per run: same graph once each seed is set to one value.
      const patched = patchGraph(stored(item), item, values, files, () => 7);
      assert.ok(patched, item.id);
      assert.deepEqual(seen && freshSeeds(structuredClone(seen), () => 7), patched);
      continue;
    }
    const refused = await submitImported({
      manifest: item,
      values,
      files,
      confirmed: true,
      consent: true,
      graph: stored(item),
      client,
      openWeightsMode: false,
      gpuQueue: false,
    });
    assert.equal(calls, 0, item.id);
    assert.equal(refused.ok, false, item.id);
    if (!refused.ok) assert.equal(refused.code, CLOSED[item.id], item.id);
  }
});
