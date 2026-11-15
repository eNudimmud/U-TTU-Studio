import test from "node:test";
import assert from "node:assert/strict";
import { uiToApi, type NodeCatalog } from "../src/lib/workflow-import/ui-to-api.ts";

const catalog: NodeCatalog = {
  nodes: {
    LoadImage: { pack: "core", inputs: [{ name: "image", kind: "widget", optional: false, upload: true }] },
    SaveImage: {
      pack: "core",
      inputs: [
        { name: "images", kind: "connection", optional: false },
        { name: "filename_prefix", kind: "widget", optional: false },
      ],
    },
    PreviewImage: { pack: "core", inputs: [{ name: "images", kind: "connection", optional: false }] },
    ShowText: {
      pack: "core",
      inputs: [
        { name: "text", kind: "widget", optional: false },
        { name: "value", kind: "connection", optional: false },
      ],
    },
  },
};

test("links follow a reroute, notes drop, and the upload widget stays out of the prompt", () => {
  const converted = uiToApi({
    nodes: [
      { id: 1, type: "LoadImage", mode: 0, widgets_values_named: { image: "hero.png", upload: "image" }, outputs: [] },
      { id: 2, type: "Reroute", mode: 0, inputs: [{ name: "", type: "IMAGE", link: 1 }] },
      { id: 3, type: "Note", mode: 0, widgets_values: ["do not send"] },
      { id: 4, type: "MarkdownNote", mode: 0, widgets_values_named: { text: "also drop" } },
      { id: 5, type: "SaveImage", mode: 0, inputs: [{ name: "images", type: "IMAGE", link: 2 }], widgets_values: ["out"] },
    ],
    links: [
      [1, 1, 0, 2, 0, "IMAGE"],
      [2, 2, 0, 5, 0, "IMAGE"],
    ],
  }, catalog);
  assert.deepEqual(converted.unknown, []);
  assert.deepEqual(converted.missing, []);
  assert.equal(converted.graph["3"], undefined);
  assert.equal(converted.graph["4"], undefined);
  assert.equal(converted.graph["2"], undefined);
  assert.equal(converted.graph["1"].inputs.image, "hero.png");
  assert.equal(converted.graph["1"].inputs.upload, undefined);
  assert.deepEqual(converted.graph["5"].inputs.images, ["1", 0]);
  assert.equal(converted.graph["5"].inputs.filename_prefix, "out");
});

test("a primitive's widget value is written onto the node it feeds", () => {
  const converted = uiToApi({
    nodes: [
      { id: 1, type: "PrimitiveStringMultiline", mode: 0, widgets_values: ["keep the lamp"] },
      { id: 2, type: "ShowText", mode: 0, inputs: [{ name: "value", type: "STRING", link: 1 }], widgets_values_named: { text: "fallback" } },
    ],
    links: [[1, 1, 0, 2, 0, "STRING"]],
  }, catalog);
  assert.equal(converted.graph["1"], undefined);
  assert.equal(converted.graph["2"].inputs.value, "keep the lamp");
  assert.equal(converted.graph["2"].inputs.text, "fallback");
  assert.deepEqual(converted.missing, []);
});

test("a subgraph flattens and its input resolves to the outer node", () => {
  const converted = uiToApi({
    nodes: [
      { id: 1, type: "LoadImage", mode: 0, widgets_values: ["hero.png", "image"] },
      {
        id: 9,
        type: "box",
        mode: 0,
        inputs: [{ name: "images", type: "IMAGE", link: 1 }],
        outputs: [{ name: "IMAGE", type: "IMAGE" }],
      },
    ],
    links: [[1, 1, 0, 9, 0, "IMAGE"]],
    definitions: {
      subgraphs: [{
        id: "box",
        inputNode: { id: -10 },
        outputNode: { id: -20 },
        nodes: [
          { id: 4, type: "PreviewImage", mode: 0, inputs: [{ name: "images", type: "IMAGE", link: 8 }] },
        ],
        links: [
          { id: 8, origin_id: -10, origin_slot: 0, target_id: 4, target_slot: 0, type: "IMAGE" },
          { id: 9, origin_id: 4, origin_slot: 0, target_id: -20, target_slot: 0, type: "IMAGE" },
        ],
      }],
    },
  }, catalog);
  assert.equal(converted.graph["9"], undefined);
  assert.deepEqual(converted.graph["9:4"].inputs.images, ["1", 0]);
  assert.equal(converted.graph["9:4"].class_type, "PreviewImage");
  assert.deepEqual(converted.unknown, []);
  assert.deepEqual(converted.missing, []);
});

test("a bypassed node is not sent and the link passes through it", () => {
  const converted = uiToApi({
    nodes: [
      { id: 1, type: "LoadImage", mode: 0, widgets_values_named: { image: "hero.png" } },
      { id: 2, type: "PreviewImage", mode: 4, inputs: [{ name: "images", type: "IMAGE", link: 1 }], outputs: [{ name: "IMAGE", type: "IMAGE" }] },
      { id: 3, type: "SaveImage", mode: 0, inputs: [{ name: "images", type: "IMAGE", link: 2 }], widgets_values_named: { filename_prefix: "out" } },
    ],
    links: [
      [1, 1, 0, 2, 0, "IMAGE"],
      [2, 2, 0, 3, 0, "IMAGE"],
    ],
  }, catalog);
  assert.equal(converted.graph["2"], undefined);
  assert.deepEqual(converted.graph["3"].inputs.images, ["1", 0]);
  assert.deepEqual(converted.missing, []);
});

test("a named widget stays when the dynamic option body does not list it", () => {
  const partial: NodeCatalog = {
    nodes: {
      ByteDance2ReferenceNodeV2: {
        pack: "api",
        inputs: [{
          name: "model",
          kind: "dynamic",
          optional: false,
          children: { "Seedance 2.5": [{ name: "reference_videos", kind: "autogrow", optional: true }] },
        }],
      },
    },
  };
  const converted = uiToApi({
    nodes: [{
      id: 39,
      type: "ByteDance2ReferenceNodeV2",
      widgets_values_named: {
        model: "Seedance 2.5",
        "model.prompt": "Transform the input video to clay style.",
        "model.reference_videos.video_1": "clip.mp4",
        control_after_generate: "randomize",
      },
    }],
  }, partial);
  assert.equal(converted.graph["39"].inputs["model.prompt"], "Transform the input video to clay style.");
  assert.equal(converted.graph["39"].inputs.control_after_generate, undefined);
});

test("a positional Seedance reference list keeps the prompt out of auto_downscale", () => {
  const converted = uiToApi({
    nodes: [{
      id: 9,
      type: "ByteDance2ReferenceNodeV2",
      widgets_values: ["Seedance 2.5", "A quiet street at dusk.", "1080p", "adaptive", 5, true, "reference", "mp4", true, false, 0, "randomize", false],
    }],
  }, {
    nodes: {
      ByteDance2ReferenceNodeV2: {
        pack: "api",
        inputs: [{ name: "model", kind: "dynamic", optional: false, children: { "Seedance 2.5": [{ name: "auto_downscale", kind: "widget", optional: true, default: true }] } }],
      },
    },
  });
  assert.equal(converted.graph["9"].inputs["model.prompt"], "A quiet street at dusk.");
  assert.equal(converted.graph["9"].inputs["model.resolution"], "1080p");
  assert.equal(converted.graph["9"].inputs["model.auto_downscale"], true);
  assert.equal(converted.graph["9"].inputs.watermark, false);
});
