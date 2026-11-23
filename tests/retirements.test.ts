import test from "node:test";
import assert from "node:assert/strict";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { WORKFLOW_JOBS } from "../src/lib/workflow-import/jobs.ts";
import { creditModels } from "../src/lib/router/catalog.ts";
import { alertsMarkdown, KNOWN_SHUTDOWNS, orderIssues, retirementAlerts } from "../src/lib/workflow-import/retirements.ts";
import type { TemplateRecord, UpstreamDiff } from "../src/lib/workflow-import/upstream.ts";

const record = (name: string): TemplateRecord => ({ name, title: name, category: "", date: null, models: [], tags: [], openSource: false, requiresCustomNodes: [], inputs: [], usage: null, minComfyUIVersion: null, fileSha: "x" });
const empty = (): UpstreamDiff => ({ from: "a", to: "b", comfyui: [], templates: { added: [], changed: [], removed: [] }, router: { added: [], changed: [], removed: [] } });
const layers = WORKFLOWS.find(item => item.id === "seedream-layers")!;

test("an imported template removed or changed, a Router model in use removed: one alert each; others are ignored", () => {
  const diff = empty();
  diff.templates.removed.push(record(layers.template), record("never_imported"));
  diff.templates.changed.push({ name: WORKFLOWS[0].template, fields: ["fileSha"] }, { name: WORKFLOWS[1].template, fields: ["tags"] });
  const model = creditModels()[0];
  diff.router.removed.push({ id: model, inputModalities: [], outputModalities: [], schemaSha: "s" }, { id: "nobody/unused", inputModalities: [], outputModalities: [], schemaSha: "s" });
  const alerts = retirementAlerts(diff, WORKFLOWS, creditModels(), "2026-11-22");
  assert.deepEqual(alerts.map(alert => [alert.kind, alert.target]), [["template retiré", "seedream-layers"], ["template modifié", WORKFLOWS[0].id], ["modèle Router retiré", model]]);
  assert.match(alertsMarkdown(alerts), /^## Retraits et arrêts\n\n- \*\*template retiré\*\* — `seedream-layers` : /);
});

test("a published shutdown is flagged while the model is in use, marked passed after its date", () => {
  const nano = KNOWN_SHUTDOWNS.find(item => item.model === "openai/gpt-5-nano")!;
  assert.equal(nano.date, "2026-12-11");
  const before = retirementAlerts(empty(), [], ["openai/gpt-5-nano"], "2026-11-22");
  assert.deepEqual(before.map(alert => alert.kind), ["arrêt annoncé"]);
  assert.match(before[0].detail, /^arrêt le 2026-12-11, remplaçant openai\/gpt-6-luna/);
  assert.match(retirementAlerts(empty(), [], ["openai/gpt-5-nano"], "2026-12-12")[0].detail, /\(passé\)/);
  assert.deepEqual(retirementAlerts(empty(), [], ["openai/gpt-6-luna"], "2026-11-22"), []);
  assert.equal(alertsMarkdown([]), "## Retraits et arrêts\n\nAucune alerte.\n");
});

test("default model rule: same-unit options run cheapest first; the one card out of order is listed for JD", () => {
  // Measured on main 598e5abf: « Retoucher une image » lists Ideogram 4.6 precise (18) after Kling 4 (20).
  // Reordering changes the default model of a card: it needs JD's OK, so the test pins the list.
  assert.deepEqual(orderIssues(WORKFLOW_JOBS, WORKFLOWS), ["edit-picture : ideogram46-precise-edit (18/run) après kling4-image-edit (20/run)"]);
  const jobs = [{ id: "card", models: ["a", "b", "c"] }];
  const price = (credits: number, unit: "run" | "second") => ({ source: "estimate_credits" as const, unit, credits });
  assert.deepEqual(orderIssues(jobs, [{ id: "a", price: price(5, "run") }, { id: "b", price: price(50, "second") }, { id: "c", price: price(9, "run") }]), []);
  assert.deepEqual(orderIssues(jobs, [{ id: "a", price: price(9, "run") }, { id: "b", price: { source: "unavailable" } }, { id: "c", price: price(5, "run") }]), ["card : c (5/run) après a (9/run)"]);
});
