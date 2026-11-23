import test from "node:test";
import assert from "node:assert/strict";
import { ecrireFiche, ficheProche, FICHE_RADIUS_M, lireFiches, type FicheLieu } from "../src/lib/repere3d/fiche.ts";

const sf: FicheLieu = { name: "Place Saint-François", lat: 46.5197, lon: 6.6334, seed: 123456, ambiance: "nuit", wish: "Pavés mouillés", photos: ["rue-abc", "pano-p1"], decor: "Saint-François nuit", updated: "2026-11-22T18:00:00.000Z" };

test("a fiche comes back for a capture of the same place, not for another one", () => {
  const fiches = lireFiches(ecrireFiche([], sf));
  assert.deepEqual(fiches, [sf]);
  // ≈ 55 m north: same place.
  assert.equal(ficheProche(fiches, 46.5202, 6.6334)?.seed, 123456);
  // ≈ 1.1 km away: another place.
  assert.equal(ficheProche(fiches, 46.5297, 6.6334), null);
  assert.equal(FICHE_RADIUS_M, 120);
});

test("a new décor at the same place replaces its fiche; other places stay", () => {
  const ouchy: FicheLieu = { ...sf, name: "Ouchy", lat: 46.5065, lon: 6.6268, seed: 7, decor: "Ouchy" };
  const first = lireFiches(ecrireFiche(lireFiches(ecrireFiche([], sf)), ouchy));
  assert.deepEqual(first.map(item => item.name), ["Ouchy", "Place Saint-François"]);
  const again = lireFiches(ecrireFiche(first, { ...sf, lat: 46.5199, seed: 99, decor: "Saint-François aube", ambiance: "aube" }));
  assert.deepEqual(again.map(item => item.decor), ["Saint-François aube", "Ouchy"]);
});

test("a broken or hostile file never throws and keeps only clean fiches", () => {
  assert.deepEqual(lireFiches(undefined), []);
  assert.deepEqual(lireFiches("{not json"), []);
  const raw = JSON.stringify({ v: 1, fiches: [
    { ...sf, ambiance: "tempête", photos: ["rue-ok", "import-123", "javascript:alert(1)", "rue-2", "rue-3", "rue-4"], wish: "x".repeat(500) },
    { ...sf, lat: 120 },
    { ...sf, seed: -1 },
    "nope",
  ] });
  const [only, ...rest] = lireFiches(raw);
  assert.equal(rest.length, 0);
  assert.equal(only.ambiance, "photos");
  assert.deepEqual(only.photos, ["rue-ok", "rue-2", "rue-3"]);
  assert.equal(only.wish.length, 240);
});
