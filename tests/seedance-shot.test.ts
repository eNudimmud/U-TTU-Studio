import assert from "node:assert/strict";
import test from "node:test";
import { optionPrice, tasksFor } from "../src/lib/outils/tasks.ts";
import { seedanceBlockoutQuote } from "../src/lib/router/price-models.ts";
import { workflowManifest } from "../src/lib/workflow-import/jobs.ts";
import { workflowPriceLabel, workflowQuote } from "../src/lib/workflow-import/quote.ts";
import { patchGraph } from "../src/lib/workflow-import/submit.ts";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ApiGraph } from "../src/lib/render/take-graph.ts";

const SHOWN: Record<string, Record<number, number>> = {
  "480p": { 4: 126, 5: 157, 8: 250, 10: 312, 15: 467 },
  "720p": { 4: 282, 5: 352, 8: 561, 10: 701, 15: 1049 },
  "1080p": { 4: 694, 5: 865, 8: 1380, 10: 1723, 15: 2581 },
};

test("a Seedance shot with no guide uses the no-reference rate at every duration and size", () => {
  for (const [resolution, row] of Object.entries(SHOWN)) {
    for (const [seconds, shown] of Object.entries(row)) {
      const priced = seedanceBlockoutQuote({ outputSeconds: Number(seconds), referenceSeconds: 0, resolution, ratio: "16:9" });
      assert.equal(priced?.shown, shown, `${seconds}s ${resolution}`);
    }
  }
});

test("short film and image to image quote their defaults, and a shorter shot updates the figure", () => {
  const film = workflowManifest("storyboard-to-video");
  const shot = workflowManifest("seedance-prompt-video");
  assert.ok(film && shot);
  assert.equal(workflowQuote(film!, {})?.credits, 701);
  assert.equal(workflowQuote(film!, { duration: "5", resolution: "720p" })?.credits, 352);
  assert.equal(workflowQuote(film!, { duration: "10", resolution: "1080p" })?.credits, 1723);
  assert.equal(workflowQuote(shot!, {})?.credits, 1049);
  assert.equal(workflowPriceLabel(film!, {}, "en"), "≈ 701 credits estimated");
  assert.equal(workflowPriceLabel(film!, { duration: "5", resolution: "720p" }, "fr"), "≈ 352 crédits estimés");
  assert.equal(workflowPriceLabel(shot!, {}, "en"), "≈ 1,049 credits estimated");
  assert.equal(workflowQuote(shot!, { duration: "8", resolution: "480p" })?.credits, 250);
  assert.equal(film!.price.source === "estimate_credits" && film!.price.llmExtra, true);
  assert.equal(shot!.warning, "seedance-faces");
  const cards = tasksFor({ creditsOnly: true });
  const two = cards.find(task => task.id === "two-pictures")!;
  assert.equal(two.options[0].card, "two-pictures-shot");
  assert.equal(two.options[0].credits, 1049);
  assert.match(optionPrice(two.options[0], "en") ?? "", /1,049/);
  const short = cards.find(task => task.id === "short-film")!;
  const board = short.options.find(option => option.card === "storyboard-film")!;
  assert.equal(board.credits, 701);
  assert.match(optionPrice(board, "en") ?? "", /701/);
});

test("the chosen duration and size are written onto the Seedance node as the graph expects them", () => {
  const root = join(import.meta.dirname, "..");
  const manifest = workflowManifest("seedance-prompt-video")!;
  const graph = JSON.parse(readFileSync(join(root, "src/workflows/story/seedance-prompt-video/graph.api.json"), "utf8")) as ApiGraph;
  const patched = patchGraph(graph, manifest, { duration: "5", resolution: "1080p", change: "the lamp turns" }, { picture: "a.png", second: "b.png" });
  assert.ok(patched);
  assert.equal(patched!["368"].inputs["model.duration"], 5);
  assert.equal(patched!["368"].inputs["model.resolution"], "1080p");
  assert.equal(typeof patched!["368"].inputs["model.duration"], "number");
});
