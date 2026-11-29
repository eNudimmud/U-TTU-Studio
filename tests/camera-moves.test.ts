import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  MOVE_IDS, MOVE_LIMITS, applyPreset, chooseUttuMove, easeUnit, exportWindow, insertShot, moveKeys, proposalShots, sampleTimeline,
  timelineSeconds, uttuDecision, type CameraTimeline,
} from "../src/lib/repere3d/camera-moves.ts";
import { fovFor } from "../src/lib/repere3d/capture.ts";
import { LocalFrame } from "../src/lib/repere3d/geo.ts";
import { pushKey, samplePath, type CameraKey } from "../src/lib/repere3d/pose.ts";

const start: CameraKey = { lat: 46, lon: 6, heading: 0, tilt: 0, fov: 45, height: 4 };

function end(preset: (typeof MOVE_IDS)[number], amount = MOVE_LIMITS[preset].amount, tilt = 0, height = 4) {
  const pose = { ...start, tilt, height };
  return moveKeys(pose, preset, amount, 5, "easeInOut")[1];
}

function local(pose: CameraKey) {
  return new LocalFrame(start.lat, start.lon).fromLonLat(pose.lon, pose.lat);
}

describe("camera move presets", () => {
  it("lists the ten moves in the mockup order", () => {
    assert.deepEqual(MOVE_IDS, ["pan", "tilt", "orbit", "push", "truck", "crane", "pedestal", "zoom", "dollyZoom", "dutch"]);
  });

  it("pans and tilts on the spot", () => {
    const panned = end("pan", 45);
    assert.equal(panned.heading, 45);
    assert.equal(panned.lat, start.lat);
    assert.equal(panned.lon, start.lon);
    assert.equal(panned.height, start.height);
    const tilted = end("tilt", 20);
    assert.equal(tilted.tilt, 20);
    assert.equal(tilted.heading, 0);
    assert.equal(tilted.lat, start.lat);
  });

  it("orbits the aim and keeps that point framed", () => {
    const pose = { ...start, tilt: -45, height: 10 };
    const keys = moveKeys(pose, "orbit", 90, 5, "easeInOut", 0);
    const landed = keys[1];
    assert.equal(keys[0].ease, "easeInOut");
    assert.ok(Math.abs(landed.height - 10) < 0.05);
    assert.ok(Math.abs(landed.heading - 90) < 1, String(landed.heading));
    const frame = new LocalFrame(pose.lat, pose.lon);
    const eye = frame.fromLonLat(landed.lon, landed.lat);
    const aim = { x: 0, z: -10 };
    const before = Math.hypot(aim.x, aim.z);
    const after = Math.hypot(aim.x - eye.x, aim.z - eye.z);
    assert.ok(Math.abs(before - after) < 0.2, `${before} → ${after}`);
  });

  it("pushes toward the aim and trucks sideways without turning", () => {
    const pushed = end("push", 2);
    const there = local(pushed);
    assert.ok(Math.abs(there.x) < 0.05, String(there.x));
    assert.ok(Math.abs(there.z + 2) < 0.15, String(there.z));
    assert.equal(pushed.heading, 0);
    assert.equal(pushed.fov, 45);
    const slid = end("truck", 2);
    const side = local(slid);
    assert.ok(Math.abs(side.x - 2) < 0.15, String(side.x));
    assert.ok(Math.abs(side.z) < 0.05, String(side.z));
    assert.equal(slid.heading, 0);
    assert.equal(slid.tilt, 0);
  });

  it("cranes with a reframed tilt and pedestals without one", () => {
    const craned = end("crane", 2, -30, 10);
    assert.ok(Math.abs(craned.height - 12) < 0.05);
    assert.ok(craned.tilt < -30, String(craned.tilt));
    assert.equal(craned.lat, start.lat);
    assert.equal(craned.lon, start.lon);
    const lifted = end("pedestal", 1.5, -30, 10);
    assert.ok(Math.abs(lifted.height - 11.5) < 0.05);
    assert.equal(lifted.tilt, -30);
    assert.equal(lifted.heading, 0);
    assert.equal(lifted.lat, start.lat);
  });

  it("zooms the lens only, and dolly-zooms the lens opposite the dolly", () => {
    const zoomed = end("zoom", 85);
    assert.equal(zoomed.fov, fovFor(85));
    assert.ok(zoomed.fov < 45);
    assert.equal(zoomed.lat, start.lat);
    assert.equal(zoomed.height, start.height);
    assert.equal(zoomed.heading, 0);
    const dolly = end("dollyZoom", 3);
    assert.ok(dolly.fov > 45, String(dolly.fov));
    const there = local(dolly);
    assert.ok(there.z < -1, String(there.z));
  });

  it("rolls the horizon for a dutch move and leaves the eye put", () => {
    const rolled = end("dutch", 15);
    assert.equal(rolled.roll, 15);
    assert.equal(rolled.lat, start.lat);
    assert.equal(rolled.lon, start.lon);
    assert.equal(rolled.heading, 0);
    assert.equal(rolled.tilt, 0);
    assert.equal(rolled.height, start.height);
    const omitted = moveKeys(start, "pan", 10, 5, "linear")[1];
    assert.equal(omitted.roll, undefined);
  });
});

describe("easing and the timeline", () => {
  const flat: CameraTimeline = {
    shots: [{
      id: "a",
      name: "Shot 1",
      seconds: 4,
      keys: [
        { ...start, height: 0 },
        { ...start, height: 8 },
      ],
    }],
  };

  it("keeps a hand-placed key linear, and ease-in-out off the linear quarter", () => {
    assert.equal(easeUnit(undefined, 0.25), 0.25);
    assert.notEqual(easeUnit("easeInOut", 0.25), easeUnit("linear", 0.25));
    const linear = sampleTimeline(flat, 1);
    assert.ok(Math.abs(linear.height - 2) < 0.05, String(linear.height));
    const curved: CameraTimeline = { shots: [{ ...flat.shots[0], keys: [{ ...flat.shots[0].keys[0], ease: "easeInOut" }, flat.shots[0].keys[1]] }] };
    const eased = sampleTimeline(curved, 1);
    assert.ok(Math.abs(eased.height - 0.5) < 0.05, String(eased.height));
    assert.ok(Math.abs(eased.height - linear.height) > 1);
    const hand = pushKey(pushKey([], flat.shots[0].keys[0]), flat.shots[0].keys[1]);
    assert.equal(hand[0].ease, undefined);
    assert.ok(Math.abs(samplePath(hand, 0.25).height - 2) < 0.05);
  });

  it("plays shot 2 only after shot 1", () => {
    const timeline: CameraTimeline = {
      shots: [
        { id: "1", name: "Shot 1", seconds: 3, keys: [{ ...start, heading: 10 }] },
        { id: "2", name: "Shot 2", seconds: 4, keys: [{ ...start, heading: 80 }] },
      ],
    };
    assert.equal(timelineSeconds(timeline), 7);
    assert.equal(sampleTimeline(timeline, 0).heading, 10);
    assert.equal(sampleTimeline(timeline, 2.9).heading, 10);
    assert.equal(sampleTimeline(timeline, 3).heading, 80);
    assert.equal(sampleTimeline(timeline, 7).heading, 80);
  });

  it("refuses a shot past 30 s and a guide under 2 s", () => {
    const pose = { ...start };
    const first = insertShot({ shots: [] }, null, { id: "1", name: "Shot 1", seconds: 12, keys: [pose] });
    assert.equal(first.ok, true);
    if (!first.ok) return;
    const second = insertShot(first.timeline, "1", { id: "2", name: "Shot 2", seconds: 12, keys: [pose] });
    assert.equal(second.ok, true);
    if (!second.ok) return;
    const third = insertShot(second.timeline, "2", { id: "3", name: "Shot 3", seconds: 8, keys: [pose] });
    assert.deepEqual(third, { ok: false, reason: "length" });
    assert.equal(second.timeline.shots.length, 2);
    assert.deepEqual(exportWindow(1.5), { ok: false, reason: "short" });
    assert.deepEqual(exportWindow(timelineSeconds(second.timeline)), { ok: true, seconds: 24 });
    assert.deepEqual(exportWindow(0), { ok: false, reason: "short" });
  });
});

describe("Uttu's proposal", () => {
  const names = { first: "Shot 1", second: "Shot 2" };
  const ids = { first: "s1", second: "s2" };

  it("picks an orbit from a high view and a push from street level, with no model", () => {
    assert.equal(chooseUttuMove({ height: 18, tilt: -4, keys: 0 }).kind, "orbit");
    assert.equal(chooseUttuMove({ height: 1.6, tilt: 0, keys: 0 }).kind, "push");
    assert.equal(chooseUttuMove({ height: 4, tilt: -20, keys: 0 }).kind, "orbit");
    assert.equal(chooseUttuMove({ height: 4, tilt: -20, keys: 2 }).kind, "push");
    const source = readFileSync(new URL("../src/lib/repere3d/camera-moves.ts", import.meta.url), "utf8");
    assert.doesNotMatch(source, /fetch\(|WebSocket|comfy|seedance|model_provider|\bfal\b|Mira/i);
  });

  it("applies the keys and leaves them untouched on not now", () => {
    const empty: CameraTimeline = { shots: [] };
    const later = uttuDecision(empty, "later", proposalShots(start, { kind: "push" }, ids, names), null);
    assert.equal(later.ok, true);
    if (!later.ok) return;
    assert.equal(later.timeline.shots.length, 0);
    const applied = uttuDecision(empty, "apply", proposalShots(start, { kind: "push" }, ids, names), null);
    assert.equal(applied.ok, true);
    if (!applied.ok) return;
    assert.equal(applied.timeline.shots.length, 1);
    assert.ok(applied.timeline.shots[0].keys.length >= 2);
    assert.equal(applied.timeline.shots[0].keys[0].ease, "easeInOut");
    const orbit = uttuDecision(empty, "apply", proposalShots(start, { kind: "orbit" }, ids, names), null);
    assert.equal(orbit.ok, true);
    if (!orbit.ok) return;
    assert.equal(orbit.timeline.shots.length, 2);
    assert.equal(orbit.timeline.shots[1].seconds, 2);
    const replaced = applyPreset(orbit.timeline, "s1", { id: "s1", name: "Shot 1", seconds: 5, keys: moveKeys(start, "pan", 45, 5, "easeInOut") });
    assert.equal(replaced.ok, true);
    if (!replaced.ok) return;
    assert.equal(replaced.timeline.shots[0].keys[1].heading, 45);
  });

  it("signs the card Uttu and never Mira", () => {
    for (const lang of ["en", "fr", "de", "es"]) {
      const text = readFileSync(new URL(`../messages/${lang}.json`, import.meta.url), "utf8");
      assert.match(text, /"sign": "Uttu"/);
      assert.equal(text.includes("Mira"), false);
    }
    const fr = readFileSync(new URL("../messages/fr.json", import.meta.url), "utf8");
    assert.match(fr, /ta vue/);
    assert.doesNotMatch(fr, /"uttu"[\s\S]{0,800}vous/);
  });

  it("explains each move in plain words, in every language", () => {
    const banned = /gratuit|\bfree\b|kostenlos|gratis|keyframe|Keyframe|fotograma/i;
    for (const lang of ["en", "fr", "de", "es"]) {
      const messages = JSON.parse(readFileSync(new URL(`../messages/${lang}.json`, import.meta.url), "utf8")) as {
        rep3d: { s2: { go: string }; path: { add: string; addHint: string; apply: string; whyMove: string; whyPart: string; whyClear: string; need: string; next: string; hint: Record<string, string>; preset: Record<string, string>; intro: { one: string; two: string; three: string }; guideWhat: string; empty: string; easeInOut: string; linear: string; amount: string; seconds: string }; uttu: { apply: string; orbit: string; push: string } };
      };
      const path = messages.rep3d.path;
      for (const id of MOVE_IDS) assert.ok(path.hint[id] && path.hint[id].length > 12, `${lang} ${id}`);
      assert.match(path.intro.one, /^1\./);
      assert.match(path.intro.two, /^2\./);
      assert.match(path.intro.three, /^3\./);
      assert.ok(path.guideWhat.length > 40);
      assert.ok(path.empty.length > 20);
      assert.ok(path.addHint.length > 12);
      assert.ok(path.whyMove.length > 8);
      assert.ok(path.next.length > 20);
      assert.notEqual(path.add, messages.rep3d.s2.go);
      assert.notEqual(path.apply, messages.rep3d.uttu.apply);
      assert.match(messages.rep3d.uttu.apply, /Uttu/);
      const places = `${path.add} ${path.addHint} ${path.need} ${path.whyPart} ${path.whyClear}`;
      assert.doesNotMatch(places, /waypoint|wegpunkt|punto de paso|point de passage/i);
      const spoken = `${path.easeInOut} ${path.linear} ${path.amount} ${path.seconds} ${path.guideWhat} ${path.next} ${messages.rep3d.uttu.orbit} ${messages.rep3d.uttu.push}`;
      assert.doesNotMatch(spoken, banned);
      assert.doesNotMatch(spoken, /\brender\b/i);
    }
  });
});
