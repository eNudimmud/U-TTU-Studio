import test from "node:test";
import assert from "node:assert/strict";
import { heureSolaire, saisonDu, seasonDay, sunFor, sunPosition } from "../src/lib/repere3d/sun.ts";
import { buildCaptureMeta, captureNote } from "../src/lib/repere3d/capture.ts";
import { lignesContexte, type Contexte } from "../src/lib/repere3d/contexte.ts";

test("a season stands for its equinox or solstice, flipped south of the equator", () => {
  assert.equal(seasonDay("hiver", 46.5), 355);
  assert.equal(seasonDay("hiver", -33.9), 172);
  assert.equal(saisonDu(new Date(Date.UTC(2026, 10, 22)), 46.5), "automne");
  assert.equal(saisonDu(new Date(Date.UTC(2026, 10, 22)), -33.9), "printemps");
  assert.equal(saisonDu(new Date(Date.UTC(2026, 0, 10)), 46.5), "hiver");
  assert.equal(heureSolaire("matin"), "09:00");
  assert.equal(heureSolaire("midi"), "12:30");
  assert.equal(heureSolaire("soir"), "17:30");
});

test("the sun follows the moment and the season: lower in winter, west in the evening, never below 8°", () => {
  const ete = sunFor("midi", "ete", 46.5);
  const hiver = sunFor("midi", "hiver", 46.5);
  assert.ok(ete.altitude > hiver.altitude + 30, `${ete.altitude} vs ${hiver.altitude}`);
  assert.ok(sunFor("soir", "ete", 46.5).azimuth > 180);
  assert.ok(sunFor("matin", "ete", 46.5).azimuth < 180);
  // A Lausanne winter evening at 17:30 solar time is below the horizon: kept at 8° so the view never goes black.
  assert.ok(sunPosition(46.5, 355, 17.5).altitude < 0);
  assert.equal(sunFor("soir", "hiver", 46.5).altitude, 8);
});

test("the capture JSON says the moment, the solar hour and the season", () => {
  const meta = buildCaptureMeta({
    place: { name: "Place Saint-François", lat: 46.52, lon: 6.633 },
    camera: { lat: 46.52, lon: 6.633, heading: 10, pitch: 0, fov: 40, height: 1.7 },
    sun: sunFor("matin", "printemps", 46.52), preset: "matin", saison: "printemps",
    look: "volumes", near: 1, far: 200, sources: ["osm"], files: { color: "a.jpg", depth: "a.depth.png", lines: "a.lines.png" },
    at: new Date(Date.UTC(2026, 10, 22)),
  });
  assert.equal(meta.sun.preset, "matin");
  assert.equal(meta.sun.heure, "09:00 (heure solaire)");
  assert.equal(meta.sun.saison, "printemps");
  assert.match(captureNote(meta), /\(printemps, 09:00 \(heure solaire\)\)\./);
});

test("the décor's text names the season by its light and colours", () => {
  const c: Contexte = { place: "Quai", city: "Lausanne", country: "Suisse", zones: [], kinds: [], tallest: 0, typical: 0, silhouette: "aucun", camera: { height: 1.7, heading: 0, pitch: 0, focal: 35 }, sun: { azimuth: 200, altitude: 20 }, saison: "automne" };
  const lines = lignesContexte(c);
  assert.ok(lines.includes("Autumn, in warm autumn light and colours."));
  assert.ok(lines.indexOf("Autumn, in warm autumn light and colours.") < lines.findIndex(line => line.startsWith("Sunlight")));
  assert.ok(!lignesContexte({ ...c, saison: undefined }).some(line => /Autumn|Winter|Spring|Summer/.test(line)));
});
