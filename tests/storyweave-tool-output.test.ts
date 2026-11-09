import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { emptySwEdit, buildTimeline, parseSwEdit, swEditJson } from "../src/lib/storyweave/timeline.ts";
import { isSoundSource, placeToolOutput, shotOverride } from "../src/lib/storyweave/tool-output.ts";
import { storyboardVide } from "../src/lib/storyboard/storyboard.ts";

const base = { at: 2, seconds: 3.24, label: "Rain on the window", soundId: "s1" };

describe("a studio tool's file lands on the StoryWeave timeline", () => {
  it("a cue recording fills its cue", () => {
    const { edit, placed } = placeToolOutput(emptySwEdit(), { ...base, output: "audio", path: "Projets/p/a/voice.mp3", cueId: "voice:p1", extras: ["Projets/p/a/voice.json"] });
    assert.deepEqual(placed, { where: "cue", id: "voice:p1" });
    assert.equal(edit.sources["voice:p1"], "Projets/p/a/voice.mp3");
    assert.deepEqual(edit.bundles["voice:p1"], ["Projets/p/a/voice.json"]);
    assert.equal(edit.sounds.length, 0);
  });

  it("another sound becomes a clip at the playhead on its track, and survives a save", () => {
    const { edit, placed } = placeToolOutput(emptySwEdit(), { ...base, output: "audio", path: "Projets/p/a/rain.mp3", track: "music" });
    assert.deepEqual(placed, { where: "sound", id: "sound:s1", track: "music" });
    const again = parseSwEdit(swEditJson(edit));
    assert.deepEqual(again.sounds, [{ id: "sound:s1", track: "music", at: 2, duration: 3.2, label: "Rain on the window" }]);
    const sb = storyboardVide({ id: "id", titre: "A night", idee: "", now: "2026-11-09T00:00:00Z" });
    const clips = buildTimeline(sb, again, new Set());
    assert.ok(clips.some(clip => clip.id === "sound:s1" && clip.track === "music" && clip.start === 2));
  });

  it("a video or picture for a shot overrides that shot only, and is not exported as sound", () => {
    const video = placeToolOutput(emptySwEdit(), { ...base, output: "video", path: "Projets/p/a/take.mp4", shotId: "p2" });
    assert.deepEqual(video.placed, { where: "take", id: "take:p2", shotId: "p2" });
    const image = placeToolOutput(video.edit, { ...base, output: "image", path: "Projets/p/a/frame.png", shotId: "p2" });
    assert.deepEqual(shotOverride(image.edit, "p2"), { take: "Projets/p/a/take.mp4", frame: "Projets/p/a/frame.png" });
    assert.deepEqual(shotOverride(image.edit, "p1"), { take: null, frame: null });
    assert.equal(isSoundSource("take:p2"), false);
    assert.equal(isSoundSource("frame:p2"), false);
    assert.equal(isSoundSource("voice:p2"), true);
  });

  it("a mesh, or a picture with no shot, stays in the assets", () => {
    assert.deepEqual(placeToolOutput(emptySwEdit(), { ...base, output: "mesh", path: "Projets/p/a/m.glb" }).placed, { where: "assets" });
    assert.deepEqual(placeToolOutput(emptySwEdit(), { ...base, output: "image", path: "Projets/p/a/i.png" }).placed, { where: "assets" });
  });
});
