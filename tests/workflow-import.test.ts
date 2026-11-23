import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { OUTILS } from "../src/lib/outils/catalogue.ts";
import { TEMPLATES_OFFICIELS } from "../src/lib/workflows/registre.ts";
import { createRenderClient } from "../src/lib/render/client.ts";
import type { ApiGraph } from "../src/lib/render/take-graph.ts";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { workflowChosenLabel, workflowPriceLabel, workflowQuote } from "../src/lib/workflow-import/quote.ts";
import { actionsForTab, blockReason, creditsWorkflows, subscriptionWorkflows, workflowById, workflowsInGroup } from "../src/lib/workflow-import/registry.ts";
import { STORY_TABS } from "../src/lib/workflow-import/schema.ts";
import type { WorkflowManifest } from "../src/lib/workflow-import/schema.ts";
import { executionPlan, patchGraph, submitImported } from "../src/lib/workflow-import/submit.ts";

const root = join(import.meta.dirname, "..");

function byId(id: string): WorkflowManifest {
  const found = workflowById(id, WORKFLOWS);
  assert.ok(found, id);
  return found;
}

function withSlots(manifest: WorkflowManifest, slots: NonNullable<WorkflowManifest["slots"]>): WorkflowManifest {
  return { ...manifest, slots };
}

const partnerGraph: ApiGraph = { "1": { class_type: "GeminiImage2Node", inputs: { image: "" } } };

test("the folder, the index and the placement table are the same workflows", () => {
  const folders: string[] = [];
  const workflowRoot = join(root, "src/workflows");
  for (const group of readdirSync(workflowRoot)) {
    for (const id of readdirSync(join(workflowRoot, group))) folders.push(id);
  }
  // The count comes from the folder: an import adds a folder and the index follows, no number to edit.
  const count = folders.length;
  assert.ok(count > 0);
  assert.equal(WORKFLOWS.length, count);
  assert.deepEqual([...folders].sort(), WORKFLOWS.map(item => item.id).sort());
  assert.deepEqual(WORKFLOWS.map(item => item.rank), Array.from({ length: count }, (_, index) => index + 1));
  assert.equal(new Set(WORKFLOWS.map(item => item.id)).size, count);
  assert.equal(new Set(WORKFLOWS.map(item => item.template)).size, count);

  const known = new Set<string>([...TEMPLATES_OFFICIELS, ...OUTILS.map(item => item.template)]);
  for (const item of WORKFLOWS) {
    assert.equal(known.has(item.template), false, item.template);
    // A real result replaces both the picture and the flag; until then it is the shared placeholder.
    if (item.thumbnailPlaceholder) assert.equal(item.thumbnail, "/workflows/placeholder.svg", item.id);
    else assert.equal(existsSync(join(root, "public", item.thumbnail)), true, `${item.id} ${item.thumbnail}`);
    assert.equal(item.routerTool, undefined);
    assert.ok(item.slots && item.slots.length > 0, item.id);
    const graph = JSON.parse(readFileSync(join(root, "src/workflows", item.group, item.id, "graph.api.json"), "utf8")) as ApiGraph;
    for (const slot of item.slots) assert.ok(graph[slot.node], `${item.id} ${slot.node}`);
    for (const input of item.inputs) {
      if (input.kind === "number" && (input.key === "seconds" || input.key === "frames" || input.key === "layers" || input.key === "images" || input.key === "minutes")) {
        assert.equal(item.slots.some(slot => slot.key === input.key), false, `${item.id} ${input.key}`);
      }
    }
  }

  assert.equal(WORKFLOWS.every(item => item.placement.surface === "quick"), true);
  assert.equal(creditsWorkflows(WORKFLOWS).length + subscriptionWorkflows(WORKFLOWS).length, WORKFLOWS.length);
  assert.deepEqual(subscriptionWorkflows(WORKFLOWS).map(item => item.id), ["scail2-replacement"]);
  assert.equal(creditsWorkflows(WORKFLOWS).some(item => item.billing === "gpu" || item.id === "scail2-replacement"), false);
  for (const tab of STORY_TABS) assert.equal(actionsForTab(tab, WORKFLOWS).length, 0);
  assert.equal(workflowsInGroup("story", WORKFLOWS).length, 33);
  assert.equal(workflowsInGroup("sound", WORKFLOWS).length, 13);
  assert.equal(workflowsInGroup("gaming", WORKFLOWS).length, 16);
  assert.equal(workflowsInGroup("edit", WORKFLOWS).length, 7);
  assert.equal(workflowsInGroup("cinema", WORKFLOWS).length, 5);
  assert.equal(workflowsInGroup("finish", WORKFLOWS).length, 6);
  const story = workflowsInGroup("story", WORKFLOWS).map(item => item.id);
  assert.ok(story.indexOf("kling4-i2v") < story.indexOf("seedance-i2v"), "picture-to-shot order");
  assert.ok(story.indexOf("heygen-talking-photo") < story.indexOf("h3-lipsync") && story.indexOf("h3-lipsync") < story.indexOf("sync-talking-image") && story.indexOf("sync-talking-image") < story.indexOf("veed-fabric"));
  assert.ok(story.indexOf("omni-flash-edit") < story.indexOf("kling4-video-edit") && story.indexOf("kling4-video-edit") < story.indexOf("seedance-video-edit"));
  assert.ok(story.indexOf("script-to-shots") < story.indexOf("storyboard-to-video") && story.indexOf("storyboard-to-video") < story.indexOf("seedance-prompt-video") && story.indexOf("seedance-prompt-video") < story.indexOf("kling-contact-shots"));
  const gaming = workflowsInGroup("gaming", WORKFLOWS).map(item => item.id);
  assert.ok(gaming.indexOf("tripo-31-multiview") < gaming.indexOf("tripo-p2-multiview"));
  const cinema = workflowsInGroup("cinema", WORKFLOWS).map(item => item.id);
  assert.ok(cinema.indexOf("product-swap") < cinema.indexOf("product-in-hand") && cinema.indexOf("product-in-hand") < cinema.indexOf("exploded-view"));
  assert.equal(byId("sprite-sheet-animated").billing, "mixed");
  assert.deepEqual(byId("sprite-sheet-animated").localCpu, ["BiRefNetRMBG"]);
  assert.equal(byId("beeble-switchx").group, "story");
  assert.equal(byId("storyboard-to-video").group, "story");
  assert.equal(byId("drama3-directed").group, "sound");
});

test("declared estimates stay rates and totals, and a missing price stays closed", () => {
  assert.equal(workflowQuote(byId("h3-max-recast"))?.credits, 455);
  assert.equal(workflowQuote(byId("h3-max-recast"), { seconds: 2 })?.credits, 182);
  assert.deepEqual(workflowQuote(byId("seedance-character-swap")), { credits: 327, high: 371, unit: "run" });
  assert.equal(workflowQuote(byId("sprite-sheet"))?.credits, 136);
  assert.equal(workflowQuote(byId("consistent-shots"))?.credits, 204);
  assert.equal(workflowQuote(byId("seedream-layers"), { layers: 3 })?.credits, 15);
  assert.equal(workflowQuote(byId("beeble-switchx"), { frames: 60 })?.credits, 60);
  assert.equal(workflowQuote(byId("seedance-video-edit"))?.high, 2504);
  assert.equal(workflowQuote(byId("contact-sheet"))?.credits, 26);
  assert.equal(workflowQuote(byId("contact-sheet"), { images: 3 })?.credits, 78);
  assert.equal(workflowQuote(byId("color-line-art"), { images: 2 })?.credits, 68);
  assert.equal(workflowQuote(byId("veed-fabric"))?.credits, 225);
  assert.equal(workflowQuote(byId("veed-fabric"), { seconds: 2 })?.credits, 90);
  assert.equal(workflowQuote(byId("eleven-speech-to-speech"))?.credits, 51);
  assert.equal(workflowQuote(byId("eleven-speech-to-speech"), { minutes: 2 })?.credits, 102);
  assert.equal(workflowQuote(byId("kling4-reference-video"))?.credits, 237);
  assert.equal(workflowQuote(byId("fish-voice-clone"))?.credits, 1);
  assert.equal(workflowQuote(byId("magnific-skin"))?.credits, 61);
  assert.equal(workflowQuote(byId("outfit-combine"))?.credits, 14);
  assert.equal(workflowQuote(byId("script-to-shots"))?.credits, 323);
  assert.equal(workflowQuote(byId("script-to-shots"), { images: 2 })?.credits, 362);
  assert.equal(workflowQuote(byId("seedance-extend"))?.credits, 210);
  assert.equal(workflowQuote(byId("seedance-extend"))?.high, 1462);
  assert.equal(workflowQuote(byId("seedance-extend"), { seconds: 2 })?.credits, 84);
  assert.equal(workflowQuote(byId("seedance-extend"), { seconds: 2 })?.high, 584.8);
  assert.equal(workflowPriceLabel(byId("seedance-extend"), { seconds: 2 }, "en"), "≈ 84–584.8 credits estimated");
  assert.equal(workflowQuote(byId("topaz-starlight"), { frames: 120 })?.credits, 84);
  assert.equal(workflowQuote(byId("topaz-astra"), { frames: 120 })?.credits, 51.6);
  assert.equal(workflowQuote(byId("magnific-upscale"))?.credits, 178);
  assert.equal(workflowQuote(byId("ltx-hdr"), { seconds: 2 })?.credits, 966);
  assert.equal(workflowQuote(byId("kling-contact-shots"))?.credits, 827);
  assert.equal(workflowQuote(byId("seedance-i2v"))?.credits, 865);
  assert.equal(workflowQuote(byId("kling4-i2v"))?.credits, 237);
  assert.equal(workflowQuote(byId("sofa-swap")), null);
  assert.equal(blockReason(byId("sofa-swap")), "no-quote");
  assert.equal(workflowPriceLabel(byId("kling4-i2v"), {}, "en"), "≈ 237 credits estimated");
  assert.match(workflowPriceLabel(byId("heygen-talking-photo"), {}, "en") ?? "", /15/);
  assert.match(workflowPriceLabel(byId("heygen-talking-photo"), {}, "en") ?? "", /per second/);
  assert.equal(workflowPriceLabel(byId("veed-fabric"), { seconds: 2 }, "en"), "≈ 90 credits estimated");
  // The card and the model list stay on the rate. The chosen length names itself, so 5 × 21 is not a second price.
  const omni = byId("omni-flash-edit");
  assert.equal(workflowPriceLabel(omni, {}, "en"), "≈ 21 credits estimated per second");
  assert.equal(workflowPriceLabel(omni, {}, "fr"), "≈ 21 crédits estimés par seconde");
  assert.equal(workflowQuote(omni, { seconds: 5 })?.credits, 105);
  assert.equal(workflowChosenLabel(omni, { seconds: 5 }, "en"), "≈ 105 credits estimated · 5 s");
  assert.equal(workflowChosenLabel(omni, { seconds: 5 }, "fr"), "≈ 105 crédits estimés · 5 s");
  assert.equal(workflowChosenLabel(omni, {}, "de"), workflowPriceLabel(omni, {}, "de"));
  assert.equal(workflowPriceLabel(byId("contact-sheet"), { images: 3 }, "en"), "≈ 78 credits estimated");
  assert.equal(workflowPriceLabel(byId("eleven-speech-to-speech"), { minutes: 2 }, "fr"), "≈ 102 crédits estimés");
  assert.equal(workflowQuote(byId("scail2-replacement")), null);
  assert.equal(workflowPriceLabel(byId("scail2-replacement"), {}, "en"), null);

  const recast = workflowPriceLabel(byId("h3-max-recast"), {}, "en");
  assert.match(recast ?? "", /credits estimated/);
  assert.match(recast ?? "", /per second/);
  assert.match(recast ?? "", /91/);
  const range = workflowPriceLabel(byId("seedance-character-swap"), {}, "en");
  assert.match(range ?? "", /327/);
  assert.match(range ?? "", /371/);
  assert.match(range ?? "", /credits estimated/);
  assert.match(workflowPriceLabel(byId("sprite-sheet"), {}, "fr") ?? "", /crédits estimés/);
  assert.match(workflowPriceLabel(byId("turnaround-sheet"), {}, "de") ?? "", /Credits geschätzt/);
  assert.match(workflowPriceLabel(byId("patina-material"), {}, "es") ?? "", /créditos estimados/);
});

test("copy names the work and does not name fal, Mira or AAA", () => {
  const lines: string[] = [];
  for (const item of WORKFLOWS) {
    lines.push(item.title.en, item.title.fr, item.title.de, item.title.es, item.line.en, item.line.fr, item.line.de, item.line.es, item.model);
    for (const input of item.inputs) {
      lines.push(input.label.en, input.label.fr, input.label.de, input.label.es);
      if (input.kind === "select") for (const option of input.options) lines.push(option.label.en, option.label.fr, option.label.de, option.label.es);
    }
  }
  lines.push(readFileSync(join(root, "src/components/app/imported-tools.tsx"), "utf8"));
  const text = lines.join("\n");
  assert.equal(/\bfal\b/i.test(text), false);
  assert.equal(/\bmira\b/i.test(text), false);
  assert.equal(/\baaa\b/i.test(text), false);
  assert.match(readFileSync(join(root, "public/workflows/placeholder.svg"), "utf8"), /Not a result/);
});

test("a run posts only after confirm, a graph and an open credits build", async () => {
  const turnaround = withSlots(byId("turnaround-sheet"), [{ key: "picture", node: "1", input: "image" }]);
  let calls = 0;
  const seen: { graph: ApiGraph | null } = { graph: null };
  const client = {
    async submit(graph: ApiGraph) {
      calls += 1;
      seen.graph = graph;
      return "job-1";
    },
  };
  const held = await submitImported({ manifest: turnaround, files: { picture: "hero.png" }, confirmed: false, graph: partnerGraph, client, openWeightsMode: false });
  assert.deepEqual(held, { ok: false, code: "confirm" });
  assert.equal(calls, 0);

  const missing = await submitImported({ manifest: turnaround, confirmed: true, graph: partnerGraph, client, openWeightsMode: false });
  assert.equal(missing.ok, false);
  assert.equal(missing.ok === false && missing.code, "missing");
  assert.equal(calls, 0);

  const sent = await submitImported({ manifest: turnaround, files: { picture: "hero.png" }, confirmed: true, graph: partnerGraph, client, openWeightsMode: false });
  assert.deepEqual(sent, { ok: true, jobId: "job-1", ceiling: 61 });
  assert.equal(calls, 1);
  assert.equal(seen.graph?.["1"]?.inputs.image, "hero.png");
  assert.equal(partnerGraph["1"]?.inputs.image, "");

  const closed = await submitImported({ manifest: turnaround, files: { picture: "hero.png" }, confirmed: true, graph: partnerGraph, client });
  assert.deepEqual(closed, { ok: false, code: "open-weights" });
  assert.equal(calls, 1);

  const sprite = withSlots(byId("sprite-sheet"), [{ key: "picture", node: "1", input: "image" }]);
  const custom = await submitImported({ manifest: sprite, files: { picture: "hero.png" }, confirmed: true, graph: partnerGraph, client, openWeightsMode: false });
  assert.deepEqual(custom, { ok: false, code: "custom-nodes" });

  const gpu = withSlots(byId("scail2-replacement"), [{ key: "picture", node: "1", input: "image" }, { key: "motion", node: "1", input: "video" }]);
  const queued = await submitImported({
    manifest: gpu,
    files: { picture: "hero.png", motion: "move.mp4" },
    confirmed: true,
    graph: { "1": { class_type: "LoadImage", inputs: {} } },
    client,
    gpuQueue: false,
  });
  assert.deepEqual(queued, { ok: false, code: "subscription" });
  assert.equal(calls, 1);

  const routed = { ...turnaround, routerTool: "vid-wan" };
  const router = await submitImported({ manifest: routed, files: { picture: "hero.png" }, confirmed: true, graph: partnerGraph, client, openWeightsMode: false });
  assert.deepEqual(router, { ok: false, code: "unwired" });
  assert.equal(executionPlan(routed).path, "router");
  assert.equal(calls, 1);
});

test("402 PAYMENT_REQUIRED on a partner graph is the closed Cloud queue, not a GPU plan, and is not tried again", async () => {
  const turnaround = withSlots(byId("turnaround-sheet"), [{ key: "picture", node: "1", input: "image" }]);
  let calls = 0;
  const fetchImpl: typeof fetch = async () => {
    calls += 1;
    return new Response(JSON.stringify({ error: { type: "PAYMENT_REQUIRED", message: "Subscription or credits required" } }), {
      status: 402,
      headers: { "content-type": "application/json" },
    });
  };
  const client = createRenderClient({ auth: { kind: "key", key: "k".repeat(24) }, fetch: fetchImpl, openWeightsMode: false });
  const result = await submitImported({
    manifest: turnaround,
    files: { picture: "hero.png" },
    confirmed: true,
    graph: structuredClone(partnerGraph),
    client,
    openWeightsMode: false,
  });
  assert.deepEqual(result, { ok: false, code: "cloud-queue" });
  assert.equal(calls, 1);
});

test("the headless path refuses before the network when the open-weights guard is on", async () => {
  const turnaround = withSlots(byId("turnaround-sheet"), [{ key: "picture", node: "1", input: "image" }]);
  let calls = 0;
  const fetchImpl: typeof fetch = async () => {
    calls += 1;
    return new Response("{}", { status: 200 });
  };
  const client = createRenderClient({ auth: { kind: "key", key: "k".repeat(24) }, fetch: fetchImpl });
  const result = await submitImported({
    manifest: turnaround,
    files: { picture: "hero.png" },
    confirmed: true,
    graph: structuredClone(partnerGraph),
    client,
  });
  assert.deepEqual(result, { ok: false, code: "open-weights" });
  assert.equal(calls, 0);
  const stored = JSON.parse(readFileSync(join(root, "src/workflows/story/turnaround-sheet/graph.api.json"), "utf8")) as ApiGraph;
  const patched = patchGraph(stored, byId("turnaround-sheet"), {}, { picture: "hero.png" });
  assert.equal(patched?.["3"]?.inputs.image, "hero.png");
  assert.equal(blockReason(byId("contact-sheet")), null);
});

test("a voice file needs consent before a paid run", async () => {
  const voice = withSlots(
    { ...byId("fish-voice-clone"), price: { source: "estimate_credits" as const, unit: "run" as const, credits: 2 } },
    [{ key: "sample", node: "1", input: "audio" }, { key: "line", node: "1", input: "text" }],
  );
  let calls = 0;
  const client = { async submit() { calls += 1; return "job"; } };
  const refused = await submitImported({
    manifest: voice,
    values: { line: "Hello there." },
    files: { sample: "voice.wav" },
    confirmed: true,
    graph: { "1": { class_type: "LoadAudio", inputs: {} } },
    client,
    openWeightsMode: false,
  });
  assert.deepEqual(refused, { ok: false, code: "consent" });
  assert.equal(calls, 0);
});
