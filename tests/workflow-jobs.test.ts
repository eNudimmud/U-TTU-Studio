import test from "node:test";
import assert from "node:assert/strict";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { defaultModel, jobByWorkflow, jobsOnShelf, NOMBRE_EMPLOIS_IMPORTES, ownJobs, subscriptionJobs, tierAt, WORKFLOW_JOBS } from "../src/lib/workflow-import/jobs.ts";

test("every imported workflow belongs to one job, and own cards are jobs", () => {
  const seen = new Map<string, string>();
  for (const job of WORKFLOW_JOBS) {
    assert.ok(job.models.length > 0, job.id);
    for (const id of job.models) {
      assert.equal(seen.has(id), false, id);
      seen.set(id, job.id);
    }
  }
  assert.deepEqual([...seen.keys()].sort(), WORKFLOWS.map(item => item.id).sort());
  assert.equal(ownJobs().length, NOMBRE_EMPLOIS_IMPORTES);
  assert.equal(NOMBRE_EMPLOIS_IMPORTES, 36);
  assert.deepEqual(jobsOnShelf("story").map(job => job.id), ["picture-to-film", "storyboard-film", "sheet-to-shots"]);
  assert.deepEqual(jobsOnShelf("cinema").map(job => job.id), ["product-swap", "product-in-hand", "color-line-art", "exploded-view"]);
  assert.deepEqual(jobsOnShelf("cast").map(job => job.id), ["sprite-sheet", "outfit", "contact-sheet", "turnaround", "consistent-shots"]);
  assert.deepEqual(jobsOnShelf("set").map(job => job.id), ["material", "replace-sofa"]);
  assert.deepEqual(jobsOnShelf("video").map(job => job.id), ["camera-move", "motion-transfer", "reference-video", "two-pictures-shot"]);
  assert.deepEqual(jobsOnShelf("retoucher").map(job => job.id), ["separate-layers", "edit-clip", "character-swap", "recast"]);
  assert.deepEqual(jobsOnShelf("son").map(job => job.id), ["voice-from-recording", "spoken-lines", "clean-audio", "translate-clip", "music", "change-voice"]);
  assert.deepEqual(jobsOnShelf("finish").map(job => job.id), ["skin", "hdr"]);
  assert.deepEqual(jobsOnShelf("creer").map(job => job.id), ["game-art", "thumbnail"]);
  assert.deepEqual(jobsOnShelf("3d").map(job => job.id), ["text-to-mesh", "multiview-mesh", "picture-to-mesh", "retopo"]);
  assert.equal(subscriptionJobs().length, 1);
});

test("a job lists its models from the cheaper path to the pro path", () => {
  const talking = jobByWorkflow("heygen-talking-photo");
  assert.deepEqual(talking?.models, ["heygen-talking-photo", "h3-lipsync", "sync-talking-image", "veed-fabric"]);
  assert.equal(talking?.intent, "vid-avatar");
  assert.equal(jobByWorkflow("seed-audio-text")?.intent, "son-bruitage-ouvert");
  assert.equal(jobByWorkflow("seedance-extend")?.intent, "vid-continuer");
  assert.equal(jobByWorkflow("magnific-relight")?.intent, "ret-eclairer-ouvert");
  const shots = jobByWorkflow("kling4-i2v");
  assert.deepEqual(shots?.models, ["kling4-i2v", "seedance-i2v"]);
  assert.equal(shots?.intent, "vid-wan");
  const edit = jobByWorkflow("omni-flash-edit");
  assert.equal(edit?.models[0], "beeble-switchx");
  assert.equal(edit?.models.at(-1), "seedance-video-edit");
  assert.equal(defaultModel(edit!), "beeble-switchx");
  const mesh = jobByWorkflow("tripo-31-multiview");
  assert.deepEqual(mesh?.models, ["tripo-31-multiview", "tripo-p2-multiview"]);
  assert.equal(tierAt(0, 6), "draft");
  assert.equal(tierAt(1, 6), "standard");
  assert.equal(tierAt(5, 6), "pro");
  assert.equal(tierAt(0, 2), "draft");
  assert.equal(tierAt(1, 2), "pro");
});
