import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LocalFrame } from "../src/lib/repere3d/geo.ts";
import { focalFor, fovFor, captureFiles, captureBundle } from "../src/lib/repere3d/capture.ts";
import { SOURCES } from "../src/lib/repere3d/sources.ts";
import { MinuteBudget, altiLines, loadAltiGrid, lv95ToWgs, parseAltiProfile, sampleGrid, gridFromSamples, wgsToLv95 } from "../src/lib/repere3d/alti.ts";
import { clearStreetSpot, judgeClearance } from "../src/lib/repere3d/clearance.ts";
import { numbersFrom, pushKey, samplePath } from "../src/lib/repere3d/pose.ts";
import { previsReady, previsQuote } from "../src/lib/repere3d/previs.ts";

describe("swissALTI3D", () => {
  it("round-trips Lausanne through LV95 within a few metres", () => {
    const [east, north] = wgsToLv95(46.517, 6.629);
    assert.ok(Math.abs(east - 2_537_868) < 5, String(east));
    assert.ok(Math.abs(north - 1_152_066) < 5, String(north));
    const back = lv95ToWgs(east, north);
    const frame = new LocalFrame(46.517, 6.629);
    const local = frame.fromLonLat(back.lon, back.lat);
    assert.ok(Math.hypot(local.x, local.z) < 3, `${local.x},${local.z}`);
  });

  it("reads DTM2 heights from a profile answer", () => {
    const rows = parseAltiProfile([
      { alts: { COMB: 1, DTM2: 447.7 }, easting: 2_537_868, northing: 1_152_066 },
      { alts: { COMB: 451.1 }, easting: 2_538_047, northing: 1_152_064 },
      { alts: {} },
    ]);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].h, 447.7);
    assert.equal(rows[1].h, 451.1);
  });

  it("covers a place with at most 16 profile lines", () => {
    const lines = altiLines(46.52, 6.63, 700);
    assert.ok(lines.length >= 4 && lines.length <= 16, String(lines.length));
    assert.ok(lines.every(line => line.points >= 4 && line.points <= 24));
  });

  it("stops at the fair-use budget and caches nothing it did not fetch", async () => {
    let now = 0;
    const budget = new MinuteBudget(2, () => now);
    assert.equal(budget.take(), true);
    assert.equal(budget.take(), true);
    assert.equal(budget.take(), false);
    now = 60_000;
    assert.equal(budget.take(), true);

    const asked: string[] = [];
    const gate = new MinuteBudget(1, () => 0);
    const samples = await loadAltiGrid({
      lat: 46.517,
      lon: 6.629,
      radius: 200,
      budget: gate,
      get: async url => {
        asked.push(url);
        assert.match(url, /^https:\/\/api3\.geo\.admin\.ch\/rest\/services\/profile\.json\?/);
        assert.match(url, /sr=2056/);
        return [{ alts: { DTM2: 450 }, easting: 2_537_868, northing: 1_152_066 }];
      },
    });
    assert.equal(asked.length, 1);
    assert.equal(samples.length, 1);
    assert.ok(Math.abs(samples[0].h - 450) < 1e-6);
  });

  it("samples a sloped grid in metres", () => {
    const grid = gridFromSamples([
      { x: 0, z: 0, h: 100 },
      { x: 40, z: 0, h: 140 },
      { x: 0, z: 40, h: 100 },
      { x: 40, z: 40, h: 140 },
    ], 40);
    assert.ok(grid);
    assert.equal(sampleGrid(grid!, 20, 0), 120);
    assert.equal(sampleGrid(grid!, 80, 0), null);
  });
});

describe("camera numbers and clearance", () => {
  it("turns a vertical field of view into a 36×24 focal length", () => {
    const numbers = numbersFrom({ lat: 46.52, lon: 6.63, heading: 10, pitch: -8, height: 4.5 }, 45);
    assert.equal(numbers.focal, focalFor(45));
    assert.equal(numbers.focal, Math.round(12 / Math.tan(45 * Math.PI / 360)));
    assert.equal(numbers.tilt, -8);
    assert.ok(Math.abs(fovFor(numbers.focal) - 45) < 1);
  });

  it("warns underground, inside, against a wall, and under a roof", () => {
    assert.equal(judgeClearance({ aboveGround: 0.2, up: Infinity, down: 0.2, sides: [9, 9, 9, 9] }).reason, "ground");
    assert.equal(judgeClearance({ aboveGround: 4.5, up: 0.3, down: 0.4, sides: [0.3, 0.4, 0.5, 0.2] }).reason, "inside");
    assert.equal(judgeClearance({ aboveGround: 4.5, up: Infinity, down: 4.5, sides: [0.4, 8, 8, 8] }).reason, "close");
    assert.equal(judgeClearance({ aboveGround: 4.5, up: 6, down: 4.5, sides: [8, 8, 8, 8] }).reason, "overhead");
    assert.equal(judgeClearance({ aboveGround: 4.5, up: Infinity, down: 4.5, sides: [6, 6, 6, 6] }).ok, true);
  });

  it("walks a street camera out from under a station", () => {
    const blocked = (x: number, z: number) => Math.hypot(x, z) < 30;
    const spot = clearStreetSpot({ x: 0, z: 0 }, 90, blocked);
    assert.ok(spot);
    assert.ok(Math.hypot(spot!.x, spot!.z) >= 30);
    assert.equal(clearStreetSpot({ x: 0, z: 0 }, 0, () => true), null);
    assert.deepEqual(clearStreetSpot({ x: 40, z: 0 }, 0, blocked), { x: 40, z: 0 });
  });
});

describe("guide path and prise-previs gate", () => {
  it("pins the tileset to 20260520 and the 3.0 label", async () => {
    const { SWISSBUILDINGS_ROOT: root } = await import("../src/lib/repere3d/swiss-buildings.ts");
    assert.match(root, /\/v1\/20260520\/tileset\.json$/);
    assert.match(SOURCES.swissbuildings.url, /swissbuildings3d-3-0/);
    assert.match(SOURCES.swissbuildings.short, /3\.0/);
    assert.match(SOURCES.swissalti.short, /swissALTI3D/);
    assert.equal(root, "https://3d.geo.admin.ch/ch.swisstopo.swissbuildings3d.3d/v1/20260520/tileset.json");
  });

  it("names colour, depth, outlines, the camera card and the guide", () => {
    const files = captureFiles("gare", "261110-1200");
    assert.match(files.color, /\.jpg$/);
    assert.match(files.depth, /\.depth\.png$/);
    assert.match(files.lines, /\.lines\.png$/);
    assert.match(files.meta, /\.json$/);
    assert.match(files.guide, /\.guide\.mp4$/);
    const bundle = captureBundle([
      `Lieux/${files.color}`,
      `Lieux/${files.depth}`,
      `Lieux/${files.lines}`,
      `Lieux/${files.meta}`,
      `Lieux/${files.guide}`,
      "Lieux/gare.quartier.json",
    ]);
    assert.equal(bundle.color, `Lieux/${files.color}`);
    assert.equal(bundle.depth, `Lieux/${files.depth}`);
    assert.equal(bundle.lines, `Lieux/${files.lines}`);
    assert.equal(bundle.camera, `Lieux/${files.meta}`);
    assert.equal(bundle.guide, `Lieux/${files.guide}`);
  });

  it("spreads keyframes across the guide and takes the short way around north", () => {
    const keys = pushKey(pushKey([], { lat: 46.52, lon: 6.63, heading: 350, tilt: 0, fov: 45, height: 4.5 }), { lat: 46.521, lon: 6.631, heading: 10, tilt: -4, fov: 50, height: 6 });
    assert.equal(keys.length, 2);
    const mid = samplePath(keys, 0.5);
    assert.ok(mid.heading < 5 || mid.heading > 355, String(mid.heading));
    assert.ok(Math.abs(mid.tilt + 2) < 0.2);
    assert.equal(pushKey(keys, { lat: 0, lon: 0, heading: 0, tilt: 0, fov: 45, height: 2 }).length, 3);
    let full = keys;
    for (let i = 0; i < 10; i += 1) full = pushKey(full, { lat: 46, lon: 6, heading: i, tilt: 0, fov: 45, height: 4 });
    assert.equal(full.length, 8);
  });

  it("keeps the paid previs behind a quote and a confirmation", () => {
    const quote = previsQuote();
    assert.ok(quote);
    assert.ok(quote!.credits > 0 && quote!.high >= quote!.credits);
    assert.equal(quote!.seconds, 5);
    assert.deepEqual(previsReady({ image: true, video: true, confirmed: false }), { ok: false, reason: "confirm" });
    assert.deepEqual(previsReady({ image: true, video: false, confirmed: true }), { ok: false, reason: "files" });
    assert.deepEqual(previsReady({ image: true, video: true, confirmed: true }), { ok: true });
  });
});
