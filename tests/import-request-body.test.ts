import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ApiGraph } from "../src/lib/render/take-graph.ts";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { submitImported } from "../src/lib/workflow-import/submit.ts";
import { uiToApi, type NodeCatalog } from "../src/lib/workflow-import/ui-to-api.ts";

const root = join(import.meta.dirname, "..");
const catalog = JSON.parse(readFileSync(join(root, "src/lib/workflow-import/comfy-nodes.json"), "utf8")) as NodeCatalog;

function manifest(id: string) {
  const found = WORKFLOWS.find(item => item.id === id);
  if (!found) throw new Error(id);
  return found;
}

function stored(id: string): ApiGraph {
  const item = manifest(id);
  return JSON.parse(readFileSync(join(root, "src/workflows", item.group, item.id, "graph.api.json"), "utf8")) as ApiGraph;
}

async function posted(id: string, values: Record<string, unknown>, files: Record<string, string>): Promise<ApiGraph> {
  let seen: ApiGraph | null = null;
  const sent = await submitImported({
    manifest: manifest(id),
    values,
    files,
    confirmed: true,
    graph: stored(id),
    client: { async submit(graph) { seen = graph; return "job-1"; } },
    openWeightsMode: false,
  });
  assert.equal(sent.ok, true, id);
  if (!seen) throw new Error("no body");
  return seen;
}

test("positional widgets land on their own inputs, including size and seed", () => {
  const outfit = uiToApi({
    nodes: [{
      id: 276,
      type: "ByteDanceSeedreamNodeV2",
      widgets_values: ["", "seedream 5.0 lite", "(2K) 2048x2048 (1:1)", 2048, 2048, 1, false, 0, "randomize", false],
    }],
  }, catalog);
  assert.deepEqual(outfit.graph["276"].inputs, {
    prompt: "",
    model: "seedream 5.0 lite",
    "model.size_preset": "(2K) 2048x2048 (1:1)",
    "model.width": 2048,
    "model.height": 2048,
    "model.max_images": 1,
    "model.fail_on_partial": false,
    seed: 0,
    watermark: false,
    thinking: true,
  });

  const seedance = uiToApi({
    nodes: [{
      id: 368,
      type: "ByteDance2ReferenceNode",
      widgets_values: ["Seedance 2.0", "", "720p", "9:16", 15, true, true, false, 0, "randomize", false],
    }],
  }, catalog);
  assert.equal(seedance.graph["368"].inputs["model.prompt"], "");
  assert.equal(seedance.graph["368"].inputs["model.resolution"], "720p");
  assert.equal(seedance.graph["368"].inputs["model.ratio"], "9:16");
  assert.equal(seedance.graph["368"].inputs["model.duration"], 15);
  assert.equal(seedance.graph["368"].inputs["model.generate_audio"], true);
  assert.equal(seedance.graph["368"].inputs["model.auto_downscale"], true);
  assert.equal(seedance.graph["368"].inputs["model.auto_upscale"], false);
  assert.equal(seedance.graph["368"].inputs.seed, 0);
  assert.equal(seedance.graph["368"].inputs.watermark, false);

  const kling = uiToApi({
    nodes: [{
      id: 148,
      type: "KlingOmniProImageToVideoNode",
      widgets_values: ["kling-v3-omni", "", "9:16", 12, "720p", "3 storyboards", "", 4, "", 4, "", 4, true, 205346978, "randomize"],
    }],
  }, catalog);
  assert.equal(kling.graph["148"].inputs.generate_audio, true);
  assert.equal(kling.graph["148"].inputs.seed, 205346978);
  assert.equal(kling.graph["148"].inputs["storyboards.storyboard_1_duration"], 4);
  assert.equal(kling.graph["148"].inputs["storyboards.storyboard_3_duration"], 4);
});

test("outfit, seedance and kling requests keep each setting on its input", async () => {
  const outfit = await posted("outfit-combine", {}, { far: "far.png", close: "close.png", outfit: "outfit.png" });
  const still = outfit["276"];
  assert.equal(still.inputs.model, "seedream 5.0 lite");
  assert.equal(still.inputs["model.size_preset"], "(2K) 2048x2048 (1:1)");
  assert.equal(still.inputs["model.width"], 2048);
  assert.equal(still.inputs["model.height"], 2048);
  assert.equal(still.inputs["model.max_images"], 1);
  assert.equal(still.inputs["model.fail_on_partial"], false);
  // Seeds are a fresh draw per run (ComfyUI « randomize »); the two Seedream passes keep one shared seed.
  assert.ok(Number.isInteger(still.inputs.seed) && Number(still.inputs.seed) >= 0 && Number(still.inputs.seed) <= 2147483647);
  assert.equal(still.inputs.watermark, false);
  assert.equal(still.inputs.thinking, true);
  assert.deepEqual(still.inputs["model.images.image_1"], ["28:275", 0]);
  assert.equal(outfit["277"].inputs.seed, still.inputs.seed);
  assert.equal(outfit["277"].inputs["model.size_preset"], "(2K) 2048x2048 (1:1)");

  const shot = await posted("seedance-prompt-video", { change: "keep the lamp" }, { picture: "a.png", second: "b.png" });
  const video = shot["368"];
  assert.equal(video.inputs["model.ratio"], "9:16");
  assert.equal(video.inputs["model.resolution"], "720p");
  assert.equal(video.inputs["model.duration"], 15);
  assert.ok(Number.isInteger(video.inputs.seed));
  assert.equal(video.inputs.watermark, false);

  const film = await posted("script-to-shots", { images: 1 }, { picture: "hero.png" });
  const kling = film["148"];
  assert.equal(kling.inputs.generate_audio, true);
  assert.ok(Number.isInteger(kling.inputs.seed));
  assert.equal(kling.inputs["storyboards.storyboard_1_duration"], 4);
  assert.equal(kling.inputs["storyboards.storyboard_2_duration"], 4);
  assert.equal(kling.inputs["storyboards.storyboard_3_duration"], 4);
});

test("restage sends either a reference image or a keyframe, never both", async () => {
  const values = { guide: "picture", change: "a surfing scene", seconds: 5 };
  const files = { clip: "clip.mp4", picture: "ref.png", keyframe: "key.png" };

  const withPicture = await posted("runway-aleph", values, files);
  const pictureVideo = Object.values(withPicture).find(node => node.class_type === "RunwayAleph2VideoToVideoNode");
  assert.ok(pictureVideo);
  assert.deepEqual(pictureVideo.inputs.prompt_images, ["2", 0]);
  assert.equal(pictureVideo.inputs.keyframes, undefined);
  assert.equal(pictureVideo.inputs.prompt, "a surfing scene");
  assert.equal(Object.values(withPicture).some(node => node.class_type === "RunwayAleph2PromptImageNode"), true);
  assert.equal(Object.values(withPicture).some(node => node.class_type === "RunwayAleph2KeyframeNode"), false);
  assert.equal(JSON.stringify(withPicture).includes("key.png"), false);
  assert.equal(JSON.stringify(withPicture).includes("ref.png"), true);

  const withKeyframe = await posted("runway-aleph", { ...values, guide: "keyframe" }, files);
  const keyVideo = Object.values(withKeyframe).find(node => node.class_type === "RunwayAleph2VideoToVideoNode");
  assert.ok(keyVideo);
  assert.deepEqual(keyVideo.inputs.keyframes, ["5", 0]);
  assert.equal(keyVideo.inputs.prompt_images, undefined);
  assert.equal(Object.values(withKeyframe).some(node => node.class_type === "RunwayAleph2KeyframeNode"), true);
  assert.equal(Object.values(withKeyframe).some(node => node.class_type === "RunwayAleph2PromptImageNode"), false);
  assert.equal(JSON.stringify(withKeyframe).includes("ref.png"), false);
  assert.equal(JSON.stringify(withKeyframe).includes("key.png"), true);

  let calls = 0;
  const missing = await submitImported({
    manifest: manifest("runway-aleph"),
    values: { guide: "keyframe", change: "a surfing scene", seconds: 5 },
    files: { clip: "clip.mp4", picture: "ref.png" },
    confirmed: true,
    graph: stored("runway-aleph"),
    client: { async submit() { calls += 1; return "job-1"; } },
    openWeightsMode: false,
  });
  assert.equal(missing.ok, false);
  if (!missing.ok) assert.equal(missing.code, "missing");
  assert.equal(calls, 0);
});
