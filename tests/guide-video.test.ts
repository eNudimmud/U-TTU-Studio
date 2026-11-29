import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import {
  GUIDE_CODEC, GUIDE_FPS, GUIDE_H, GUIDE_MAX_SECONDS, GUIDE_MIN_PIXELS, GUIDE_MIN_SECONDS, GUIDE_PHOTO, GUIDE_SECONDS, GUIDE_W,
  guideFrameCount, guidePixels, guideSeconds, guideSize,
} from "../src/lib/repere3d/guide-video.ts";
import { PATH_SECONDS } from "../src/lib/repere3d/pose.ts";

describe("guide export", () => {
  it("is 1280×720 or 720×1280, both above the reference-video pixel floor", () => {
    assert.deepEqual(guideSize("16:9"), { width: 1280, height: 720 });
    assert.deepEqual(guideSize("9:16"), { width: 720, height: 1280 });
    assert.deepEqual(guideSize(), { width: GUIDE_W, height: GUIDE_H });
    assert.equal(GUIDE_W / GUIDE_H, 16 / 9);
    for (const aspect of ["16:9", "9:16"] as const) {
      const { width, height } = guideSize(aspect);
      assert.ok(width * height >= GUIDE_MIN_PIXELS, `${aspect} ${width * height}`);
      assert.equal(guidePixels(aspect), width * height);
      assert.equal(width % 2, 0);
      assert.equal(height % 2, 0);
    }
  });

  it("runs at 24 fps H.264, inside the 24–60 window", () => {
    assert.equal(GUIDE_FPS, 24);
    assert.ok(GUIDE_FPS >= 24 && GUIDE_FPS <= 60);
    assert.equal(GUIDE_CODEC, "avc");
    const source = readFileSync(new URL("../src/lib/repere3d/guide-video.ts", import.meta.url), "utf8");
    assert.match(source, /getFirstEncodableVideoCodec\(\[GUIDE_CODEC\]/);
    assert.doesNotMatch(source, /"vp9"|"av1"/);
  });

  it("clamps the path duration to 2–30 s and counts frames at 24 fps", () => {
    assert.equal(PATH_SECONDS, 5);
    assert.equal(GUIDE_SECONDS, PATH_SECONDS);
    assert.ok(PATH_SECONDS >= GUIDE_MIN_SECONDS && PATH_SECONDS <= GUIDE_MAX_SECONDS);
    assert.equal(guideSeconds(5), 5);
    assert.equal(guideSeconds(2), 2);
    assert.equal(guideSeconds(30), 30);
    assert.equal(guideSeconds(1.9), 2);
    assert.equal(guideSeconds(0), 2);
    assert.equal(guideSeconds(-4), 2);
    assert.equal(guideSeconds(30.01), 30);
    assert.equal(guideSeconds(90), 30);
    assert.equal(guideSeconds(Number.NaN), GUIDE_SECONDS);
    assert.equal(guideSeconds(Number.POSITIVE_INFINITY), GUIDE_SECONDS);
    assert.equal(guideFrameCount(5), 120);
    assert.equal(guideFrameCount(2), 48);
    assert.equal(guideFrameCount(30), 720);
    assert.equal(guideFrameCount(0), 48);
    assert.equal(guideFrameCount(90), 720);
    assert.equal(guideFrameCount(5) / GUIDE_FPS, 5);
  });

  it("drapes the orthophoto by default", () => {
    assert.equal(GUIDE_PHOTO, true);
  });

  it("keeps a timeline length at 24 fps inside 2–30 s", () => {
    assert.equal(guideSeconds(10), 10);
    assert.equal(guideFrameCount(10), 240);
    assert.equal(guideFrameCount(10) / GUIDE_FPS, 10);
    assert.equal(guideSeconds(12.5), 12.5);
    assert.equal(guideFrameCount(12.5), 300);
    assert.equal(guideSeconds(1), 2);
    assert.equal(guideFrameCount(31), 720);
    const engine = readFileSync(new URL("../src/components/app/reperage/engine.ts", import.meta.url), "utf8");
    assert.match(engine, /guideFrameCount\(seconds\)/);
    assert.match(engine, /options\?\.at/);
    assert.match(engine, /pose\.roll/);
  });
});
