import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { patchGraph } from "../src/lib/workflow-import/submit.ts";
import { workflowQuote } from "../src/lib/workflow-import/quote.ts";
import type { ApiGraph } from "../src/lib/render/take-graph.ts";

// 2K presets of IDEOGRAM_46_SIZES in ComfyUI comfy_api_nodes/nodes_ideogram.py (read 22.11.2026).
// At quality « medium », every 2K size has one price (0.0858 $ → ≈ 18 credits); only 4K costs more.
const COMFY_2K = new Set(["(2K) 2048x2048 (1:1)", "(2K) 1440x2880 (1:2)", "(2K) 2880x1440 (2:1)", "(2K) 1664x2496 (2:3)", "(2K) 2496x1664 (3:2)", "(2K) 1792x2240 (4:5)", "(2K) 2240x1792 (5:4)", "(2K) 1440x2560 (9:16)", "(2K) 2560x1440 (16:9)", "(2K) 1600x2560 (5:8)", "(2K) 2560x1600 (8:5)", "(2K) 1728x2304 (3:4)", "(2K) 2304x1728 (4:3)"]);

const item = WORKFLOWS.find(entry => entry.id === "ideogram46-image")!;
const graph = JSON.parse(readFileSync("src/workflows/cinema/ideogram46-image/graph.api.json", "utf8")) as ApiGraph;

test("Ideogram 4.6 text image: the format chosen reaches the model (no more forced square)", () => {
  const format = item.inputs.find(input => input.key === "format");
  assert.ok(format && format.kind === "select");
  assert.equal(format.options[0].value, "(2K) 2048x2048 (1:1)");
  for (const option of format.options) assert.ok(COMFY_2K.has(option.value), option.value);
  const sent = patchGraph(graph, item, { prompt: "Affiche « Fête du lac »", format: "(2K) 1440x2560 (9:16)" }, {});
  assert.equal(sent?.["1"].inputs["model.size"], "(2K) 1440x2560 (9:16)");
  assert.equal(sent?.["1"].inputs["model.quality"], "medium");
});

test("every format keeps the same quote", () => {
  const format = item.inputs.find(input => input.key === "format");
  assert.ok(format && format.kind === "select");
  for (const option of format.options) assert.equal(workflowQuote(item, { format: option.value })?.credits, 18);
});
