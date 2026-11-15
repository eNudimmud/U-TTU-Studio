import test from "node:test";
import assert from "node:assert/strict";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { defaultModel, jobByWorkflow, jobsInGroup, NOMBRE_EMPLOIS_IMPORTES, ownJobs, subscriptionJobs, tierAt, WORKFLOW_JOBS } from "../src/lib/workflow-import/jobs.ts";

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
  assert.equal(jobsInGroup("story").length, 16);
  assert.equal(jobsInGroup("gaming").length, 7);
  assert.equal(jobsInGroup("sound").length, 7);
  assert.equal(jobsInGroup("edit").length, 2);
  assert.equal(jobsInGroup("cinema").length, 4);
  assert.equal(jobsInGroup("finish").length, 2);
  assert.equal(subscriptionJobs().length, 1);
});

test("a job lists its models from the cheaper path to the pro path", () => {
  const talking = jobByWorkflow("heygen-talking-photo");
  assert.deepEqual(talking?.models, ["heygen-talking-photo", "h3-lipsync", "sync-talking-image", "veed-fabric"]);
  assert.equal(talking?.intent, undefined);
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
