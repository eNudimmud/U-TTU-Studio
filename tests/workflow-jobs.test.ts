import test from "node:test";
import assert from "node:assert/strict";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { GRAPH_GAPS } from "../src/lib/workflow-import/gaps.gen.ts";
import { defaultModel, jobById, jobByWorkflow, jobsOnShelf, NOMBRE_EMPLOIS_IMPORTES, ownJobs, subscriptionJobs, workflowManifest, workflowsForIntent, WORKFLOW_JOBS, type JobShelf } from "../src/lib/workflow-import/jobs.ts";
import type { Control } from "../src/lib/workflow-import/schema.ts";

function requiredFiles(id: string): string {
  const manifest = workflowManifest(id);
  assert.ok(manifest, id);
  return manifest.inputs.flatMap((input: Control) => input.kind === "file" && input.required ? [`${input.media}:${input.max ?? 1}`] : []).sort().join(",");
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
      const files = job.models.map(requiredFiles);
      assert.deepEqual(files, files.map(() => files[0]), `${job.id} ${files.join(" / ")}`);
      const names = job.models.map(id => workflowManifest(id)!.model);
      assert.equal(new Set(names).size, names.length, names.join(" | "));
    }
  }
  const withheld = ["hunyuan-smart-topology"];
  assert.deepEqual([...seen.keys()].sort(), WORKFLOWS.map(item => item.id).filter(id => !withheld.includes(id)).sort());
  for (const id of withheld) {
    assert.equal(jobByWorkflow(id), null, id);
    assert.equal(WORKFLOW_JOBS.some(job => job.models.includes(id)), false, id);
  }
  assert.equal(ownJobs().length, NOMBRE_EMPLOIS_IMPORTES);
  assert.deepEqual(jobsOnShelf("story").map(job => job.id), ["picture-to-film", "storyboard-film", "sheet-to-shots"]);
  assert.deepEqual(jobsOnShelf("cinema").map(job => job.id), ["product-swap", "product-in-hand", "color-line-art", "exploded-view"]);
  assert.deepEqual(jobsOnShelf("cast").map(job => job.id), ["outfit", "contact-sheet", "contact-references", "turnaround"]);
  assert.deepEqual(jobsOnShelf("set").map(job => job.id), ["material-text", "material-picture", "material-extract", "material-pbr"]);
  assert.deepEqual(jobsOnShelf("video").map(job => job.id), ["talking-from-line", "camera-move", "motion-transfer", "two-pictures-shot"]);
  assert.deepEqual(jobsOnShelf("retoucher").map(job => job.id), ["separate-layers", "edit-with-reference", "new-set-light", "edit-clip", "edit-with-still", "restage-clip", "replace-person"]);
  assert.deepEqual(jobsOnShelf("son").map(job => job.id), ["voice-from-recording", "clean-voice", "clean-clip-sound", "translate-clip", "music", "sound-from-picture", "sound-from-clip", "change-voice"]);
  assert.deepEqual(jobsOnShelf("finish").map(job => job.id), ["relight-reference", "skin", "creative-upscale", "hdr"]);
  assert.deepEqual(jobsOnShelf("creer").map(job => job.id), ["game-art", "thumbnail"]);
  assert.deepEqual(jobsOnShelf("3d").map(job => job.id), ["text-to-mesh", "multiview-mesh", "views-to-mesh"]);
  assert.equal(subscriptionJobs().length, 1);
});

test("a shared card is one job, and each option has its own name", () => {
  for (const id of ["patina-material", "patina-image-material", "patina-extract", "patina-pbr"]) {
    assert.equal(jobByWorkflow(id)?.models.length, 1, id);
  }
  assert.deepEqual(jobByWorkflow("patina-material")?.title.en, "Material from text");
  assert.deepEqual(jobByWorkflow("patina-image-material")?.title.en, "Material from a picture");
  assert.deepEqual(jobByWorkflow("patina-pbr")?.title.en, "Make a 3D-ready texture");
  assert.deepEqual(jobByWorkflow("patina-extract")?.title.en, "Extract a material");

  const picture = jobByWorkflow("flux3-regions");
  assert.deepEqual(picture?.models, ["flux3-regions", "ideogram-edit"]);
  assert.equal(picture?.intent, "ret-modifier");
  assert.equal(workflowManifest("flux3-regions")?.model, "Flux 3 regions");
  assert.equal(workflowManifest("ideogram-edit")?.model, "Ideogram 4.5 precise");

  const mesh = jobByWorkflow("rodin-3d");
  assert.deepEqual(mesh?.models, ["rodin-3d", "tripo-sheet-3d", "meshy-smart-topology"]);
  assert.equal(mesh?.intent, "3d-point");
  assert.match(workflowManifest("tripo-sheet-3d")?.model ?? "", /with views/);
  assert.equal(workflowManifest("meshy-smart-topology")?.inputs.some(input => input.kind === "number"), true);
  assert.equal(workflowManifest("rodin-3d")?.inputs.some(input => input.kind === "number"), false);

  const shots = jobByWorkflow("kling4-i2v");
  assert.deepEqual(shots?.models, ["kling4-i2v", "seedance-i2v"]);
  assert.equal(shots?.intent, "vid-wan");
  assert.match(workflowManifest("seedance-i2v")?.model ?? "", /1080p/);

  const edit = jobByWorkflow("omni-flash-edit");
  assert.deepEqual(edit?.models, ["omni-flash-edit", "seedance-video-edit", "kling4-video-edit"]);
  assert.equal(defaultModel(edit!), "omni-flash-edit");
  assert.equal(jobByWorkflow("runway-aleph")?.id, "restage-clip");
  assert.equal(jobByWorkflow("kling-omni-edit")?.id, "edit-with-still");

  const voice = jobByWorkflow("h3-lipsync");
  assert.deepEqual(voice?.models, ["h3-lipsync", "sync-talking-image", "veed-fabric"]);
  assert.equal(voice?.intent, "vid-avatar");
  assert.equal(jobByWorkflow("heygen-talking-photo")?.intent, undefined);
  assert.match(workflowManifest("veed-fabric")?.model ?? "", /Fabric 1\.0/);

  assert.deepEqual(jobByWorkflow("h3-reframe")?.models, ["h3-reframe", "ltx-reframe"]);
  assert.equal(jobByWorkflow("h3-reframe")?.intent, "vid-recadrer");
  assert.equal(jobByWorkflow("seedance-extend")?.intent, "vid-continuer");
  assert.equal(jobByWorkflow("drama3-directed")?.intent, "son-voix-ouverte");
  assert.equal(jobByWorkflow("drama3-dialogue")?.intent, "son-dialogue");
  assert.deepEqual(jobByWorkflow("veed-clean-audio")?.models, ["veed-clean-audio", "eleven-isolate"]);
  assert.equal(jobByWorkflow("veed-clean-video")?.models.length, 1);
  assert.deepEqual(jobByWorkflow("seedance-character-swap")?.models, ["seedance-character-swap", "h3-max-recast"]);
  assert.equal(jobByWorkflow("hunyuan-retopo-uv"), null);
  assert.equal(workflowManifest("hunyuan-retopo-uv")?.model, "Hunyuan3D UVs");
  assert.equal(jobByWorkflow("hunyuan-smart-topology"), null);
  assert.equal(jobByWorkflow("tripo-31-multiview")?.models.length, 1);
  assert.equal(jobByWorkflow("tripo-p2-multiview")?.models.length, 1);

  const clone = jobByWorkflow("fish-voice-clone");
  assert.deepEqual(clone?.models, ["fish-voice-clone", "heygen-voice"]);

  const sharpen = jobByWorkflow("topaz-astra");
  assert.deepEqual(sharpen?.models, ["topaz-astra", "topaz-starlight"]);
  assert.equal(sharpen?.intent, "vid-finaliser");
  assert.equal(workflowManifest("topaz-astra")?.model, "Topaz Astra 2");

  assert.equal(jobByWorkflow("seed-audio-text")?.intent, "son-bruitage-ouvert");
  assert.equal(jobByWorkflow("magnific-relight")?.intent, undefined);
  assert.equal(jobByWorkflow("magnific-upscale")?.intent, undefined);
  assert.equal(jobByWorkflow("kling4-reference-video")?.intent, "vid-omni");
  assert.equal(jobByWorkflow("kling4-reference-video")?.title.en, "Shoot from references");
  assert.equal(jobByWorkflow("sofa-swap"), null);
  assert.equal(workflowManifest("sofa-swap")?.price.source, "unavailable");
});

test("a visible card never offers a model whose official graph is incomplete", () => {
  const shelves: JobShelf[] = ["creer", "cast", "set", "video", "retoucher", "son", "finish", "3d", "cinema", "story"];
  const visible = [
    ...shelves.flatMap(shelf => jobsOnShelf(shelf)),
    ...subscriptionJobs(),
  ];
  const intents = [...new Set(WORKFLOW_JOBS.flatMap(job => job.intent ? [job.intent] : []))];
  for (const intent of intents) {
    for (const manifest of workflowsForIntent(intent)) {
      assert.deepEqual([...(GRAPH_GAPS[manifest.id] ?? [])], [], manifest.id);
    }
  }
  for (const job of visible) {
    assert.ok(job.models.length > 0, job.id);
    for (const id of job.models) assert.deepEqual([...(GRAPH_GAPS[id] ?? [])], [], `${job.id} ${id}`);
    assert.equal(jobById(job.id)?.id, job.id);
  }
  for (const id of ["hunyuan-retopo-uv", "hunyuan-smart-topology", "sprite-sheet-animated", "sprite-sheet", "iso-miniatures", "consistent-shots", "aspect-extend", "sofa-swap"]) {
    assert.equal(jobByWorkflow(id), null, id);
    assert.equal(workflowManifest(id)?.id, id, id);
  }
  assert.equal(jobsOnShelf("3d").some(job => job.id === "retopology"), false);
  assert.equal(jobById("retopology"), null);
});
