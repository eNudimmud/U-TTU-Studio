import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { grapheFinition, regenere } from "../src/lib/look/graphs.ts";

describe("Finish graph", () => {
  it("enhances a kept take and never redraws it", () => {
    const graph = grapheFinition({ video: "kept.mp4" });
    assert.equal(regenere(graph), false);
    assert.equal(Object.values(graph).some(node => /KSampler|EmptyLatent|WanImageToVideo/.test(node.class_type)), false);
  });
});
