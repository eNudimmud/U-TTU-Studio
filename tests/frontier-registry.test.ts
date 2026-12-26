import test from "node:test";
import assert from "node:assert/strict";
import { flux, models, type Profile } from "../registry/index.ts";
import { estimate, scenarios, selection, shortlist } from "../registry/selection.ts";
import { lab, watchOnly } from "../registry/watch.ts";
import { matrix } from "../registry/matrix.ts";

test("V1 has exactly three scenarios and shared video cards", () => {
  assert.deepEqual(Object.keys(scenarios), ["cinema", "anime", "3d"]);
  assert.deepEqual(shortlist("cinema").map(p => p.name), ["FLUX 3.1", "Nano Banana 3", "Seedance 2.6", "HappyWan", "MiniMax H3 Max"]);
  assert.deepEqual(shortlist("anime").map(p => p.name), ["Seedream 5.5", "Animagine 4", "Kling 3.0 Omni", "Kling 4.0", "Kling 4.5 Preview", "PixVerse V7", "Seedance 2.6", "MiniMax H3 Max"]);
  assert.deepEqual(matrix("3d").map(p => p.modèle), ["Meshy 7.5", "Tripo 3.5", "Hunyuan3D 3.6", "TRELLIS.2"]);
  assert.ok(selection("3d", "hunyuan")?.optional);
  for (const id of ["seedance", "h3"]) assert.equal(selection("cinema", id), selection("anime", id));
  assert.deepEqual(shortlist("anime", true).map(p => p.id), ["animagine"]);
  assert.deepEqual(shortlist("3d", true).map(p => p.id), ["trellis"]);
  assert.deepEqual(shortlist("cinema", true), []);
  assert.equal(selection("3d", "flux31"), undefined);
});

test("no implicit activation, archived catalog, watch or lab in V1", () => {
  const cards: Profile[] = Object.values(models);
  assert.equal(cards.length, 15);
  for (const [id, card] of Object.entries(models)) {
    assert.equal(card.id, id);
    assert.equal(new URL(card.source).protocol, "https:");
    assert.ok(![...watchOnly, lab].some(name => card.name === String(name)));
  }
  assert.deepEqual(cards.filter(m => m.adapter), [flux]);
  assert.equal(estimate(flux, { mode: "fast", aspect_ratio: "16:9" }), 15);
  assert.equal(estimate(flux, { mode: "quality", aspect_ratio: "1:1" }), 30);
  assert.equal(estimate(flux, { mode: "fast", aspect_ratio: "16:9", extra: "x" }), undefined);
  assert.equal(estimate(flux, { mode: "anything", aspect_ratio: "1:1" }), undefined);
  assert.equal(estimate(models.banana, {}), undefined);
});
