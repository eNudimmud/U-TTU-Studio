import test from "node:test";
import assert from "node:assert/strict";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { defaultModel, jobByWorkflow, jobsOnShelf, NOMBRE_EMPLOIS_IMPORTES, ownJobs, subscriptionJobs, workflowManifest, WORKFLOW_JOBS } from "../src/lib/workflow-import/jobs.ts";
import type { Control } from "../src/lib/workflow-import/schema.ts";

function shape(id: string): string {
  const manifest = workflowManifest(id);
  assert.ok(manifest, id);
  const parts = manifest.inputs.map((input: Control) => {
    if (input.kind === "file") return `${input.kind}:${input.media}:${input.required}`;
    if (input.kind === "toggle") return input.kind;
    return `${input.kind}:${input.required}`;
  });
  return `${parts.join(",")}=>${manifest.output}`;
}

test("every imported workflow belongs to one job, and own cards are jobs", () => {
  const seen = new Map<string, string>();
  const titles = new Set<string>();
  for (const job of WORKFLOW_JOBS) {
    assert.ok(job.models.length > 0, job.id);
    assert.equal(titles.has(job.title.en), false, job.title.en);
    titles.add(job.title.en);
    for (const id of job.models) {
      assert.equal(seen.has(id), false, id);
      seen.set(id, job.id);
    }
    if (job.models.length > 1) {
      const shapes = job.models.map(shape);
      assert.deepEqual(shapes, shapes.map(() => shapes[0]), job.id);
      const names = job.models.map(id => workflowManifest(id)!.model);
      assert.equal(new Set(names).size, names.length, names.join(" | "));
    }
  }
  assert.deepEqual([...seen.keys()].sort(), WORKFLOWS.map(item => item.id).sort());
  assert.equal(ownJobs().length, NOMBRE_EMPLOIS_IMPORTES);
  assert.deepEqual(jobsOnShelf("story").map(job => job.id), ["picture-to-film", "storyboard-film", "sheet-to-shots"]);
  assert.deepEqual(jobsOnShelf("cinema").map(job => job.id), ["product-swap", "product-in-hand", "color-line-art", "exploded-view"]);
  assert.deepEqual(jobsOnShelf("cast").map(job => job.id), ["sprite-animated", "sprite-frames", "iso-miniatures", "outfit", "contact-sheet", "contact-references", "turnaround", "consistent-shots"]);
  assert.deepEqual(jobsOnShelf("set").map(job => job.id), ["material-text", "material-picture", "material-extract", "material-pbr", "replace-sofa"]);
  assert.deepEqual(jobsOnShelf("video").map(job => job.id), ["talking-from-line", "talking-from-voice", "speak-the-line", "widen-frame", "reframe-clip", "extend-frame", "extend-shot", "camera-move", "motion-transfer", "reference-video", "two-pictures-shot"]);
  assert.deepEqual(jobsOnShelf("retoucher").map(job => job.id), ["separate-layers", "edit-with-reference", "new-set-light", "edit-clip", "edit-with-still", "restage-clip", "change-shot", "character-swap", "recast"]);
  assert.deepEqual(jobsOnShelf("son").map(job => job.id), ["voice-from-recording", "directed-voice", "dialogue", "clean-voice", "clean-clip-sound", "isolate-voice", "translate-clip", "music", "sound-from-picture", "sound-from-clip", "change-voice"]);
  assert.deepEqual(jobsOnShelf("finish").map(job => job.id), ["relight-reference", "skin", "creative-upscale", "hdr"]);
  assert.deepEqual(jobsOnShelf("creer").map(job => job.id), ["game-art", "thumbnail"]);
  assert.deepEqual(jobsOnShelf("3d").map(job => job.id), ["text-to-mesh", "multiview-mesh", "views-to-mesh", "picture-to-mesh", "mesh-budget", "smart-topology", "retopo-uv"]);
  assert.equal(subscriptionJobs().length, 1);
});

test("a shared card is one job, and each option has its own name", () => {
  for (const id of ["patina-material", "patina-image-material", "patina-extract", "patina-pbr"]) {
    assert.equal(jobByWorkflow(id)?.models.length, 1, id);
  }
  assert.deepEqual(jobByWorkflow("patina-material")?.title.en, "Material from text");
  assert.deepEqual(jobByWorkflow("patina-image-material")?.title.en, "Material from a picture");
  assert.deepEqual(jobByWorkflow("patina-pbr")?.title.en, "PBR maps from a picture");
  assert.deepEqual(jobByWorkflow("patina-extract")?.title.en, "Extract a material");

  const picture = jobByWorkflow("flux3-regions");
  assert.deepEqual(picture?.models, ["flux3-regions", "ideogram-edit"]);
  assert.equal(picture?.intent, "ret-modifier");
  assert.equal(workflowManifest("flux3-regions")?.model, "Flux 3 regions");
  assert.equal(workflowManifest("ideogram-edit")?.model, "Ideogram 4.5 precise");

  const mesh = jobByWorkflow("rodin-3d");
  assert.deepEqual(mesh?.models, ["rodin-3d", "tripo-sheet-3d"]);
  assert.match(workflowManifest("tripo-sheet-3d")?.model ?? "", /with views/);

  const shots = jobByWorkflow("kling4-i2v");
  assert.deepEqual(shots?.models, ["kling4-i2v", "seedance-i2v"]);
  assert.equal(shots?.intent, "vid-wan");
  assert.match(workflowManifest("seedance-i2v")?.model ?? "", /1080p/);

  const edit = jobByWorkflow("omni-flash-edit");
  assert.deepEqual(edit?.models, ["omni-flash-edit", "kling4-video-edit"]);
  assert.equal(defaultModel(edit!), "omni-flash-edit");

  const voice = jobByWorkflow("h3-lipsync");
  assert.deepEqual(voice?.models, ["h3-lipsync", "veed-fabric"]);
  assert.equal(voice?.intent, undefined);
  assert.match(workflowManifest("veed-fabric")?.model ?? "", /Fabric 1\.0/);

  const clone = jobByWorkflow("fish-voice-clone");
  assert.deepEqual(clone?.models, ["fish-voice-clone", "heygen-voice"]);

  const sharpen = jobByWorkflow("topaz-astra");
  assert.deepEqual(sharpen?.models, ["topaz-astra", "topaz-starlight"]);
  assert.equal(sharpen?.intent, "vid-finaliser");
  assert.equal(workflowManifest("topaz-astra")?.model, "Topaz Astra 2");

  assert.equal(jobByWorkflow("seed-audio-text")?.intent, "son-bruitage-ouvert");
  assert.equal(jobByWorkflow("seedance-extend")?.intent, undefined);
  assert.equal(jobByWorkflow("magnific-relight")?.intent, undefined);
  assert.equal(jobByWorkflow("magnific-upscale")?.intent, undefined);
  assert.equal(jobByWorkflow("heygen-talking-photo")?.intent, undefined);
});
