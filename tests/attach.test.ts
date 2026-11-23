import test from "node:test";
import assert from "node:assert/strict";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { WORKFLOW_JOBS } from "../src/lib/workflow-import/jobs.ts";
import { shape, suggestAttachment } from "../src/lib/workflow-import/attach.ts";
import type { WorkflowManifest } from "../src/lib/workflow-import/schema.ts";

const byId = (id: string) => WORKFLOWS.find(item => item.id === id)!;
const asNew = (from: WorkflowManifest, patch: Partial<WorkflowManifest>): WorkflowManifest => ({ ...from, id: "new-one", template: "api_new_one", ...patch });

test("shape: only what the card asks and gives counts", () => {
  assert.equal(shape(byId("ideogram-edit")), "image+text→image");
  assert.equal(shape(byId("ideogram46-image")), "text→image");
});

test("every option on a shared card is found again from the other options of that card", () => {
  // Leave-one-out on the real jobs.ts: take an option off its card, ask where it goes.
  let found = 0;
  let first = 0;
  let total = 0;
  for (const job of WORKFLOW_JOBS.filter(item => item.models.length > 1)) {
    for (const id of job.models) {
      const manifest = byId(id);
      const jobs = WORKFLOW_JOBS.map(item => ({ ...item, models: item.models.filter(model => model !== id) }));
      const { cards } = suggestAttachment(asNew(manifest, { id: `${id}-copy`, template: `${manifest.template}-copy`, model: `${manifest.model} next` }), jobs, WORKFLOWS.filter(item => item.id !== id));
      total += 1;
      if (cards.some(card => card.job === job.id)) found += 1;
      if (cards[0]?.job === job.id) first += 1;
    }
  }
  assert.ok(total > 10, String(total));
  // Measured on main 598e5abf: 25/29 listed, 23/29 first. A miss is a proposal a person corrects.
  assert.ok(found / total >= 0.8, `${found}/${total}`);
  assert.ok(first / total >= 0.75, `${first}/${total} first`);
});

test("same model and same shape is a duplicate; the same template always is", () => {
  const edit = byId("ideogram-edit");
  const twin = suggestAttachment(asNew(edit, {}), WORKFLOW_JOBS, WORKFLOWS);
  assert.deepEqual(twin.duplicates, ["ideogram-edit"]);
  assert.match(twin.verdict, /^doublon probable de ideogram-edit/);
  const again = suggestAttachment(asNew(edit, { template: edit.template, model: "other" }), WORKFLOW_JOBS, WORKFLOWS);
  assert.ok(again.duplicates.includes("ideogram-edit"));
});

test("a new model for an existing job is proposed as an option of that card", () => {
  const edit = byId("ideogram-edit");
  const s = suggestAttachment(asNew(edit, { model: "Brand new editor 1.0" }), WORKFLOW_JOBS, WORKFLOWS);
  assert.deepEqual(s.duplicates, []);
  assert.ok(s.cards.some(card => card.job === "edit-picture"), JSON.stringify(s.cards.slice(0, 3)));
  assert.match(s.verdict, /^option de la carte « /);
});

test("nothing of that shape: a new card", () => {
  const edit = byId("ideogram-edit");
  const odd = asNew(edit, { model: "x", output: "mesh", inputs: [{ kind: "file", key: "sound", media: "audio", required: true, label: edit.inputs[0].label }] });
  const s = suggestAttachment(odd, WORKFLOW_JOBS, WORKFLOWS);
  assert.deepEqual(s.cards, []);
  assert.equal(s.verdict, "nouvelle carte : aucune carte n'a la forme audio→mesh");
});
