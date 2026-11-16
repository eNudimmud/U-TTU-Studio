import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ApiGraph } from "../src/lib/render/take-graph.ts";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { sampleResidue } from "../src/lib/workflow-import/sample-residue.ts";

const root = join(import.meta.dirname, "..");

test("imported graphs do not keep template sample text or media outside an input slot", () => {
  const leftover: string[] = [];
  for (const item of WORKFLOWS) {
    const graph = JSON.parse(readFileSync(join(root, "src/workflows", item.group, item.id, "graph.api.json"), "utf8")) as ApiGraph;
    for (const hit of sampleResidue(graph, item.slots ?? [])) {
      leftover.push(`${item.id} ${hit.node}.${hit.input}: ${hit.value.slice(0, 140).replace(/\s+/g, " ")}`);
    }
  }
  assert.deepEqual(leftover, []);
});
