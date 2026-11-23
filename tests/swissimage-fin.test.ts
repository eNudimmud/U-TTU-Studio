import test from "node:test";
import assert from "node:assert/strict";
import { SWISS_Z, SWISS_Z_FINE, swissPhotoLayers, tileSize, tilesAround } from "../src/lib/repere3d/geo.ts";
import { loadRadius } from "../src/lib/repere3d/styles.ts";

const lausanne = { lat: 46.5197, lon: 6.6334 };

test("the ground photo is z16 everywhere, then z17 (twice as fine) around the place", () => {
  const desk = swissPhotoLayers(loadRadius(false) * 1.1, false);
  assert.deepEqual(desk.map(layer => layer.z), [SWISS_Z, SWISS_Z_FINE]);
  assert.equal(desk[1].radius, 450);
  const phone = swissPhotoLayers(loadRadius(true) * 1.1, true);
  assert.equal(phone[1].radius, 300);
  assert.equal(phone[1].max, 25);
  // ≈ 1.6 m then ≈ 0.8 m per pixel at Lausanne (256-pixel tiles, scaled by cos(latitude)).
  const k = Math.cos(lausanne.lat * Math.PI / 180);
  assert.equal(Math.round(tileSize(SWISS_Z) * k / 256 * 10) / 10, 1.6);
  assert.equal(Math.round(tileSize(SWISS_Z_FINE) * k / 256 * 10) / 10, 0.8);
});

test("no layer is cut by its cap: every tile it touches is fetched", () => {
  for (const mobile of [false, true]) {
    for (const layer of swissPhotoLayers(loadRadius(mobile) * 1.1, mobile)) {
      const all = tilesAround(lausanne.lon, lausanne.lat, layer.radius, layer.z, 1000);
      assert.ok(all.length <= layer.max, `${mobile ? "phone" : "desktop"} z${layer.z}: ${all.length} > ${layer.max}`);
    }
  }
});

test("a small view never asks for a fine ring larger than itself", () => {
  const [, fine] = swissPhotoLayers(200, false);
  assert.equal(fine.radius, 200);
});
