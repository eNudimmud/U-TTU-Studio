import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  diffMarkdown, diffSnapshots, isEmptyDiff, releasesFromGitHub, routerIdsFromLlms, routerRecord,
  stableJson, templatePath, templateShasFromTree, templatesFromIndex, type UpstreamSnapshot,
} from "../src/lib/workflow-import/upstream.ts";

const root = join(import.meta.dirname, "..");
const sha = (value: string) => createHash("sha256").update(value).digest("hex");

const index = [
  { title: "Image", category: "Foundation", templates: [
    { name: "image_a", title: "A", date: "2026-11-20", models: ["Qwen Image 3"], tags: ["Image"], openSource: true, usage: 10, io: { inputs: [{ nodeType: "LoadImage", mediaType: "image" }, { nodeType: "LoadImage", mediaType: "image" }] } },
    { name: "api_b", title: "B", date: "2026-11-21", models: ["Kling"], tags: ["Video"], openSource: false, requiresCustomNodes: ["comfyui-kjnodes"], minComfyUIVersion: "0.46.0" },
  ] },
  { title: "Video", templates: [{ name: "image_a", title: "duplicate is ignored" }, { name: "c" }, { title: "no name is ignored" }] },
];
const tree = { tree: [
  { path: "templates/image_a.json", sha: "1111" },
  { path: "templates/api_b.json", sha: "2222" },
  { path: "templates/index.json", sha: "9999" },
  { path: "templates/index.fr.json", sha: "9998" },
  { path: "templates/image_a-1.webp", sha: "3333" },
  { path: "scripts/x.json", sha: "4444" },
] };

function snap(takenAt: string, patch: Partial<UpstreamSnapshot> = {}): UpstreamSnapshot {
  return {
    version: 1, takenAt,
    sources: { templatesCommit: "abc", routerList: "llms", releases: "rel" },
    templates: templatesFromIndex(index, templateShasFromTree(tree)),
    router: [routerRecord("openai/gpt-6-luna", { paths: { "/v2/models/openai/gpt-6-luna": { post: { requestBody: { a: 1 } } } }, "x-comfy-router-input-modalities": ["text", "image"], "x-comfy-router-output-modalities": ["text"] }, sha)],
    comfyui: [{ tag: "v0.46.0", publishedAt: "2026-11-18T22:55:32Z" }],
    ...patch,
  };
}

test("index.json: one record per template name, the fields triage needs, the workflow file sha", () => {
  const records = templatesFromIndex(index, templateShasFromTree(tree));
  assert.deepEqual(records.map(item => item.name), ["api_b", "c", "image_a"]);
  const a = records.find(item => item.name === "image_a")!;
  assert.equal(a.title, "A");
  assert.equal(a.category, "Image");
  assert.deepEqual(a.inputs, ["LoadImage:image"]);
  assert.equal(a.openSource, true);
  assert.equal(a.fileSha, "1111");
  const b = records.find(item => item.name === "api_b")!;
  assert.deepEqual(b.requiresCustomNodes, ["comfyui-kjnodes"]);
  assert.equal(b.minComfyUIVersion, "0.46.0");
  const c = records.find(item => item.name === "c")!;
  assert.equal(c.openSource, null);
  assert.equal(c.fileSha, null);
  assert.equal(c.date, null);
  assert.deepEqual(templateShasFromTree(tree), { image_a: "1111", api_b: "2222" });
  assert.throws(() => templatesFromIndex({}), /list of categories/);
});

test("Router: ids from llms.txt, media lists and a schema hash that ignores key order", () => {
  const llms = "- [gpt-6-luna](/router-schemas/openai/gpt-6-luna.json)\n- [x](https://docs.comfy.org/router-schemas/veed/clean-audio.json)\n- [gpt-6-luna](/router-schemas/openai/gpt-6-luna.json)\n- [Guide](/guide.md)";
  assert.deepEqual(routerIdsFromLlms(llms), ["openai/gpt-6-luna", "veed/clean-audio"]);
  const one = routerRecord("m", { paths: { p: { post: { requestBody: { b: [1, { d: 2, c: 3 }], a: true } } } }, "x-comfy-router-input-modalities": ["text", "image"] }, sha);
  const two = routerRecord("m", { paths: { p: { post: { requestBody: { a: true, b: [1, { c: 3, d: 2 }] } } } }, "x-comfy-router-input-modalities": ["image", "text"] }, sha);
  assert.deepEqual(one, two);
  assert.deepEqual(one.inputModalities, ["image", "text"]);
  assert.equal(routerRecord("m", {}, sha).schemaSha, null);
  assert.equal(stableJson({ b: 1, a: [null, "x"] }), '{"a":[null,"x"],"b":1}');
});

test("ComfyUI releases: newest first, drafts and pre-releases left out", () => {
  const releases = releasesFromGitHub([
    { tag_name: "v0.44.0", published_at: "2026-11-04T01:12:27Z" },
    { tag_name: "v0.47.0-rc1", published_at: "2026-11-21T00:00:00Z", prerelease: true },
    { tag_name: "v0.46.0", published_at: "2026-11-18T22:55:32Z" },
    { tag_name: "draft", published_at: "2026-11-22T00:00:00Z", draft: true },
  ]);
  assert.deepEqual(releases.map(item => item.tag), ["v0.46.0", "v0.44.0"]);
});

test("diff: same record is empty; added, changed (not usage), removed templates and Router models, new releases", () => {
  const before = snap("2026-11-22T11:10:00Z");
  assert.equal(isEmptyDiff(diffSnapshots(before, before)), true);
  assert.match(diffMarkdown(diffSnapshots(before, before)), /Rien de nouveau\./);

  const templates = before.templates
    .filter(item => item.name !== "c")
    .map(item => item.name === "image_a" ? { ...item, usage: 9999 } : item.name === "api_b" ? { ...item, fileSha: "2223", models: ["Kling", "Kling 4"] } : item);
  templates.push({ ...before.templates[0], name: "new_one", title: "Nouveau", openSource: false, requiresCustomNodes: [] });
  const after = snap("2026-11-23T11:10:00Z", {
    templates,
    router: [
      { ...before.router[0], schemaSha: "changed" },
      { id: "veed/clean-audio", inputModalities: ["audio"], outputModalities: ["audio"], schemaSha: "s" },
    ],
    comfyui: [{ tag: "v0.47.0", publishedAt: "2026-11-23T08:00:00Z" }, ...before.comfyui],
  });
  const diff = diffSnapshots(before, after);
  assert.deepEqual(diff.templates.added.map(item => item.name), ["new_one"]);
  assert.deepEqual(diff.templates.changed, [{ name: "api_b", fields: ["models", "fileSha"] }]);
  assert.deepEqual(diff.templates.removed.map(item => item.name), ["c"]);
  assert.deepEqual(diff.router.added.map(item => item.id), ["veed/clean-audio"]);
  assert.deepEqual(diff.router.changed, [{ name: "openai/gpt-6-luna", fields: ["schemaSha"] }]);
  assert.deepEqual(diff.comfyui.map(item => item.tag), ["v0.47.0"]);
  const md = diffMarkdown(diff);
  assert.match(md, /Relevé Comfy : 2026-11-22 → 2026-11-23/);
  assert.match(md, /Nouveaux templates \(1\)/);
  assert.match(md, /`new_one` — Nouveau .*nœud partenaire \(abonnement Cloud \+ crédits\)/);
  assert.match(md, /`api_b` : models, fileSha/);
  assert.match(md, /Templates retirés \(1\)/);
  assert.match(md, /`veed\/clean-audio` \(audio → audio\)/);
  assert.match(md, /v0\.47\.0 \(2026-11-23\)/);
  assert.equal(templatePath({ ...before.templates[0], openSource: null }), "non renseigné");
});

test("the committed record is a full, readable snapshot of the three sources", () => {
  const record = JSON.parse(readFileSync(join(root, "src/lib/workflow-import/upstream/snapshot.json"), "utf8")) as UpstreamSnapshot;
  assert.equal(record.version, 1);
  assert.ok(record.sources.templatesCommit && /^[0-9a-f]{40}$/.test(record.sources.templatesCommit));
  assert.ok(record.templates.length > 700, String(record.templates.length));
  assert.equal(new Set(record.templates.map(item => item.name)).size, record.templates.length);
  assert.ok(record.templates.every(item => item.fileSha), "every template has its workflow file sha");
  assert.ok(record.router.length > 300, String(record.router.length));
  assert.ok(record.router.some(item => item.id === "openai/gpt-6-luna"));
  assert.ok(record.comfyui.length > 0 && /^v\d+\.\d+\.\d+$/.test(record.comfyui[0].tag));
  assert.equal(isEmptyDiff(diffSnapshots(record, record)), true);
});
