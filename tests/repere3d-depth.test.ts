import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { disparityByte, linearToDisparity } from "../src/lib/repere3d/depth.ts";
import { cadreImages } from "../src/lib/creation/decor-cadre.ts";
import { stillGraph } from "../src/lib/creation/still.ts";
import { DECOR_3D_TEMPLATE } from "../src/lib/render/decor-3d.ts";

describe("exact depth of the 3D view for the décor", () => {
  it("re-encodes linear depth (near = white) as disparity, the encoding measured with FLUX depth", () => {
    // Ends stay put: nearest white, farthest and sky black.
    assert.equal(disparityByte(255, 10, 1000), 255);
    assert.equal(disparityByte(0, 10, 1000), 0);
    // Halfway in linear depth (z ≈ 505 m) is close to far in disparity: 1/z puts the contrast near the camera.
    const mid = disparityByte(128, 10, 1000);
    assert.ok(mid > 0 && mid < 10, String(mid));
    // Monotonic: nearer is never darker.
    let last = -1;
    for (let v = 0; v <= 255; v += 1) { const d = disparityByte(v, 0.5, 260); assert.ok(d >= last); last = d; }
    assert.throws(() => disparityByte(10, 0, 100));
    assert.throws(() => disparityByte(10, 50, 50));
  });

  it("rewrites RGBA pixels in place, grey and opaque", () => {
    const px = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255, 200, 200, 200, 0]);
    linearToDisparity(px, 1, 100);
    assert.deepEqual([...px.slice(0, 8)], [255, 255, 255, 255, 0, 0, 0, 255]);
    assert.equal(px[8], px[9]);
    assert.equal(px[9], px[10]);
    assert.equal(px[11], 255);
  });

  it("sends the depth first when there is one, and the graph has no Lotus", () => {
    const frame = new File([new Uint8Array([1])], "cadre.png", { type: "image/png" });
    const depth = new File([new Uint8Array([2])], "depth.png", { type: "image/png" });
    const a = new File([new Uint8Array([3])], "a.jpg", { type: "image/jpeg" });
    const packed = cadreImages({ frame, depth, photos: [a] });
    assert.equal(packed.layout, "depth-style");
    assert.deepEqual(packed.files.map(f => f.name), ["depth.png", "a.jpg"]);
    const graph = stillGraph({ kind: "cadre-decor", prompt: "x", images: ["uttu-cadre-depth.png", "uttu-lieu-1.jpg"], seed: 1, template: DECOR_3D_TEMPLATE, cadreLayout: "depth-style" });
    const text = JSON.stringify(graph);
    assert.ok(!/lotus/i.test(text));
    const structure = Object.values(graph).find(node => node.class_type === "InstructPixToPixConditioning")!;
    const scale = graph[(structure.inputs.pixels as [string, number])[0]]!;
    const load = graph[(scale.inputs.image as [string, number])[0]]!;
    assert.equal(load.inputs.image, "uttu-cadre-depth.png");
    assert.ok(Object.values(graph).some(node => node.class_type === "StyleModelApply"));
    // Without a depth (old browser), the colour frame and Lotus, as before.
    assert.equal(cadreImages({ frame, depth: null, photos: [a] }).layout, "structure-style");
  });
});
