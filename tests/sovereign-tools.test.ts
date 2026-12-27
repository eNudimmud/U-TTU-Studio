import assert from "node:assert/strict";
import { cropBox, swatches } from "../app/image-math.ts";
import test from "node:test";
import { choicesFor, local, spaces, styleGroups } from "../app/directions.ts";
import { models } from "../registry/index.ts";
import { workflows } from "../registry/workflows.ts";
import { scenarios, type Scenario } from "../registry/selection.ts";

test("each tool offers only its own medium, without losing any of the 15 models", () => {
  for (const space of Object.keys(scenarios) as Scenario[]) {
    const seen = new Set<string>();
    for (const tool of spaces[space].tools) {
      const cards = choicesFor(space, tool);
      if (local(tool)) {
        assert.deepEqual(cards, []);
        continue;
      }
      assert.ok(cards.length);
      for (const card of cards) {
        assert.equal(card.medium, tool === "mesh" ? "3D" : tool === "video" ? "Vidéo" : "Image");
        if (tool === "retouch") assert.equal(card.adapter?.edit, true);
        seen.add(card.id);
      }
      const styles = styleGroups(space, tool);
      assert.equal("Mouvement" in styles, tool === "video");
    }
    assert.deepEqual(seen, new Set(scenarios[space]));
  }
  assert.deepEqual(choicesFor("anime", "retouch"), []);
  assert.deepEqual(choicesFor("cinema", "mesh"), []);
  assert.deepEqual(choicesFor("3d", "video"), []);
});

test("crop coordinates stay inside the original at every edge, including portrait photos", () => {
  for (const [w, h] of [[1001, 400], [1024, 1024], [510, 1931]]) {
    for (const zoom of [1, 1.25, 4]) for (const f of ["1:1", "9:16", "16:9", "4:3", "3:2"]) {
      const a = cropBox(w, h, f, zoom, -100, -100);
      const b = cropBox(w, h, f, zoom, w + 100, h + 100);
      assert.equal(a.x + a.y, 0);
      assert.equal(b.x + b.width, w);
      assert.equal(b.y + b.height, h);
    }
  }
  assert.deepEqual(cropBox(800, 600, "1:1", 2, 400, 300), { x: 250, y: 150, width: 300, height: 300 });
});

test("palette ignores transparent pixels and groups similar colours", () => {
  assert.deepEqual(swatches(new Uint8ClampedArray([255, 0, 0, 0])), []);
  assert.deepEqual(swatches(new Uint8ClampedArray([0, 0, 255, 255, 255, 0, 0, 255,
    255, 0, 0, 255, 255, 17, 2, 255, 255, 255, 255, 0])), ["#FF0000", "#0000FF"]);
});

test("guides cover only the shortlist and cannot supply an execution endpoint", () => {
  assert.deepEqual(Object.keys(workflows).sort(), Object.keys(models).sort());
  for (const items of Object.values(workflows)) {
    assert.ok(items.length > 0);
    for (const entry of items) {
      assert.deepEqual(Object.keys(entry).sort(), ["inputs", "name", "source"]);
      assert.ok(entry.inputs.trim() && entry.name.trim());
      const url = new URL(entry.source);
      assert.equal(url.protocol, "https:");
      assert.doesNotMatch(url.host, /comfy|pollo/);
    }
  }
});
