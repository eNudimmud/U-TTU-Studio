import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { workflowPriceLabel, workflowQuote } from "../src/lib/workflow-import/quote.ts";
import { selectDefault } from "../src/lib/workflow-import/schema.ts";
import { patchGraph } from "../src/lib/workflow-import/submit.ts";
import type { ApiGraph } from "../src/lib/render/take-graph.ts";

// ComfyUI comfy_api_nodes/nodes_ideogram.py, _ideogram_precise_edit_price_badge
// (read 22.11.2026). Ideogram 4.6 precise edit, USD. 211 credits = 1 USD.
const USD = {
  very_low: [0.01144],
  low: [0.0429, 0.0858],
  medium: [0.0858, 0.286],
  high: [0.3146, 0.858],
} as const;
const credits = (usd: number) => Math.round(usd * 211 * 100) / 100;

const item = WORKFLOWS.find(entry => entry.id === "ideogram46-precise-edit")!;
const graph = JSON.parse(readFileSync("src/workflows/edit/ideogram46-precise-edit/graph.api.json", "utf8")) as ApiGraph;

test("Ideogram 4.6 precise edit: quality changes the graph and the price", () => {
  const quality = item.inputs.find(input => input.key === "quality");
  assert.ok(quality && quality.kind === "select");
  assert.deepEqual(quality.options.map(option => option.value), ["very_low", "low", "medium", "high"]);
  assert.equal(selectDefault(quality), "medium");
  assert.equal(item.price.source === "estimate_credits" && item.price.credits, credits(USD.medium[0]));
  assert.equal(item.price.source === "estimate_credits" && item.price.high, credits(USD.medium[1]));
  for (const option of quality.options) {
    const band = USD[option.value as keyof typeof USD];
    assert.equal(option.credits, credits(band[0]), option.value);
    assert.equal(option.high, band[1] === undefined ? undefined : credits(band[1]), option.value);
    const quote = workflowQuote(item, { quality: option.value });
    assert.equal(quote?.credits, credits(band[0]));
    assert.equal(quote?.high, credits(band[1] ?? band[0]));
    const sent = patchGraph(graph, item, { picture: "x", change: "the red door becomes blue", quality: option.value }, { picture: "door.png" });
    assert.equal(sent?.["20"].inputs["model.quality"], option.value);
  }
});

test("the open choice is Standard, and Fast is one price", () => {
  assert.equal(workflowPriceLabel(item, {}, "en"), "≈ 18.1–60.35 credits estimated");
  assert.equal(workflowPriceLabel(item, { quality: "very_low" }, "fr"), "≈ 2,41 crédits estimés");
  assert.equal(workflowPriceLabel(item, { quality: "high" }, "en"), "≈ 66.38–181.04 credits estimated");
});
