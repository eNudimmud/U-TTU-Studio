import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { examples, spaces } from "../app/directions.ts";
import { models } from "../registry/index.ts";
import { workflows } from "../registry/workflows.ts";
import { scenarios, type Scenario } from "../registry/selection.ts";

test("the 12 shortcuts and curated examples resolve locally in their own workspace", () => {
  for (const space of Object.keys(scenarios) as Scenario[]) {
    const { tools, picks } = spaces[space];
    const items = examples[space];
    assert.equal(new Set(tools).size, 4);
    assert.equal(new Set(picks).size, 4);
    assert.equal(new Set(items.map(i => i.id)).size, items.length);
    for (const tool of tools) {
      if (tool === "Retouche") assert.equal(space, "cinema");
      else assert.ok(items.some(i => i.group === tool), tool);
    }
    for (const id of picks) assert.ok(items.find(i => i.id === id)?.image, id);
    for (const item of items) {
      assert.ok(item.text.trim() && item.name.trim());
      for (const src of [item.image, item.clip?.mp4, item.clip?.webm]) {
        if (!src) continue;
        assert.match(src, /^\/(?:promptotheque|studio|exemples)\//);
        assert.ok(existsSync("public" + src), src);
      }
    }
  }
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
