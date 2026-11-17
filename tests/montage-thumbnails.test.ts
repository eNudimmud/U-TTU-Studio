import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { vignette, vignette2x, vignetteAnimee } from "../src/lib/outils/vignettes.ts";

const STILLS = ["mont-titre", "montage"] as const;
const LOOPS = ["vid-effacer-video", "vid-fond-video", "vid-vert", "vid-fond-remplacer"] as const;

test("Montage and Fix video-edit cards have 640x400 stills, @2x, and loops where the tool moves", () => {
  for (const id of [...STILLS, ...LOOPS]) {
    assert.equal(vignette(id), `/exemples/vignettes/${id}.webp`);
    assert.equal(vignette2x(id), `/exemples/vignettes/${id}@2x.webp`);
    assert.equal(existsSync(`public/exemples/vignettes/${id}.webp`), true, id);
    assert.equal(existsSync(`public/exemples/vignettes/${id}@2x.webp`), true, `${id}@2x`);
  }
  for (const id of LOOPS) {
    assert.deepEqual(vignetteAnimee(id), { webm: `/exemples/vignettes/${id}.webm`, mp4: `/exemples/vignettes/${id}.mp4` });
    assert.equal(existsSync(`public/exemples/vignettes/${id}.webm`), true, `${id}.webm`);
    assert.equal(existsSync(`public/exemples/vignettes/${id}.mp4`), true, `${id}.mp4`);
  }
  for (const id of STILLS) assert.equal(vignetteAnimee(id), null, id);
});
