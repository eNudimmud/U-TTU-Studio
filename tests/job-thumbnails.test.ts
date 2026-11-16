import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { vignette, vignette2x, vignetteAnimee } from "../src/lib/outils/vignettes.ts";
import { jobById } from "../src/lib/workflow-import/jobs.ts";

// 2026-11-16 batch: finished thumbnails on imported job cards, keyed by job id.
const STILLS = ["separate-layers", "edit-with-reference", "product-swap", "product-in-hand", "thumbnail", "contact-references",
  "picture-to-film", "storyboard-film", "two-pictures-shot", "sound-from-picture", "sound-from-clip", "change-voice"];
const LOOPS = ["color-line-art", "exploded-view", "skin", "edit-clip", "edit-with-still", "restage-clip", "replace-person",
  "character-replacement", "clean-voice", "clean-clip-sound"];
// Not ready (weak render or blocked on the Router): they keep the family glyph.
const WITHOUT = ["outfit", "hdr", "new-set-light", "game-art", "material-text", "material-picture", "material-extract", "material-pbr",
  "views-to-mesh", "multiview-mesh", "relight-reference", "creative-upscale", "voice-from-recording", "music", "translate-clip", "talking-from-line", "text-to-mesh"];

test("each finished job card has its 640x400 still, its @2x and, for moving jobs, its loop", () => {
  for (const id of [...STILLS, ...LOOPS]) {
    assert.ok(jobById(id), `job ${id}`);
    assert.equal(vignette(id), `/exemples/vignettes/${id}.webp`);
    assert.equal(vignette2x(id), `/exemples/vignettes/${id}@2x.webp`);
    assert.equal(existsSync(`public/exemples/vignettes/${id}.webp`), true, id);
    assert.equal(existsSync(`public/exemples/vignettes/${id}@2x.webp`), true, id);
  }
  for (const id of LOOPS) {
    assert.deepEqual(vignetteAnimee(id), { webm: `/exemples/vignettes/${id}.webm`, mp4: `/exemples/vignettes/${id}.mp4` });
    assert.equal(existsSync(`public/exemples/vignettes/${id}.webm`), true, id);
    assert.equal(existsSync(`public/exemples/vignettes/${id}.mp4`), true, id);
  }
  for (const id of STILLS) assert.equal(vignetteAnimee(id), null, id);
});

test("jobs without a finished thumbnail keep the glyph", () => {
  for (const id of WITHOUT) {
    assert.ok(jobById(id), `job ${id}`);
    assert.equal(vignette(id), null, id);
  }
});
