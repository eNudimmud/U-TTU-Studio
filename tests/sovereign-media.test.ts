import test from "node:test";
import assert from "node:assert/strict";
import { adapterReference, referenceFiles, takeReference } from "../registry/media.ts";
import { models, type VideoTake, type Profile } from "../registry/index.ts";
import { scenarios } from "../registry/selection.ts";

const take = {
  takeId: "take-017", durationMs: 5000, clip: new File(["clip bytes"], "private.mp4", { type: "video/mp4" }),
  prompt: "private prompt", pollingUrl: "https://invalid.example/signed", token: "secret",
} satisfies VideoTake & Record<string, unknown>;
const frame = (atMs: number) => ({
  takeId: take.takeId, atMs, image: new File([String(atMs)], "private.png", { type: "image/png" }),
  providerJob: "secret",
});

test("clip and timed frames are distinct capabilities and activate no V1 model", async () => {
  const clip = takeReference(take);
  const stills = takeReference(take, [frame(0), frame(4900)]);
  const imagesOnly = { frames: { max: 2 } };
  assert.throws(() => adapterReference(clip, imagesOnly));
  assert.throws(() => adapterReference(stills, { clip: true }));
  assert.throws(() => adapterReference(stills, { frames: { max: 1 } }));
  assert.throws(() => adapterReference(clip));
  assert.equal(adapterReference(stills, imagesOnly).kind, "frames");
  const files = referenceFiles(adapterReference(clip, { clip: true }));
  assert.deepEqual([...files.keys()], ["clip.mp4", "reference.json"]);
  assert.equal(await files.get("clip.mp4")!.text(), "clip bytes");
  assert.doesNotMatch(await files.get("reference.json")!.text(), /private|signed|secret/);
  assert.deepEqual(Object.keys(scenarios), ["cinema", "anime", "3d"]);
  for (const m of Object.values<Profile>(models)) assert.equal(m.adapter?.referenceInputs, undefined);
});

test("frame export contains only the chosen images, source identity and measured timing", async () => {
  const ref = takeReference(take, [frame(20), frame(4010)]);
  assert.ok(!("clip" in ref));
  const files = referenceFiles(ref);
  assert.deepEqual([...files.keys()], ["frame-20.png", "frame-4010.png", "reference.json"]);
  assert.equal("name" in files.get("frame-20.png")!, false);
  assert.equal(await files.get("frame-4010.png")!.text(), "4010");
  assert.deepEqual(JSON.parse(await files.get("reference.json")!.text()), {
    schema: "uttu/take-reference/1", takeId: "take-017", durationMs: 5000, kind: "frames",
    entries: [20, 4010].map(atMs => ({ path: "frame-" + atMs + ".png", mime: "image/png", atMs })),
  });
});

test("no fallback to the clip on invalid selections or mixed takes", () => {
  for (const selection of [[], [frame(-1)], [frame(5000)], [frame(2.2)], [frame(10), frame(10)],
    [frame(20), frame(19)], [{ ...frame(1), takeId: "other" }], [{ ...frame(1), image: take.clip }]]) {
    assert.throws(() => takeReference(take, selection));
  }
  assert.throws(() => takeReference({ ...take, clip: new Blob([], { type: "video/mp4" }) }));
  assert.throws(() => takeReference({ ...take, takeId: "https://private.test/video" }));
});
