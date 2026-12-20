import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addCamera, setCameraFocal } from "../src/lib/volumes/cameras.ts";
import { captureSize, fovFor } from "../src/lib/volumes/lens.ts";

describe("cinema lens", () => {
  it("gives Super 35 at 35 mm and 2.39 a horizontal field near 39 degrees", () => {
    const fov = fovFor(35, "s35", "2.39");
    assert.ok(Math.abs(fov - 39) < 0.5, String(fov));
    assert.ok(fovFor(85, "s35", "2.39") < fov);
  });

  it("sizes a capture from the aspect, long edge 1536, multiples of 8", () => {
    assert.deepEqual(captureSize("16:9"), { width: 1536, height: 864 });
    assert.deepEqual(captureSize("2.39"), { width: 1536, height: 640 });
    assert.deepEqual(captureSize("9:16"), { width: 864, height: 1536 });
    assert.equal(captureSize("1.85").width % 8, 0);
    assert.equal(captureSize("1.85").height % 8, 0);
    assert.equal(Math.max(captureSize("4:3").width, captureSize("4:3").height), 1536);
  });

  it("places a camera at eye height and keeps a typed focal between 12 and 300", () => {
    const cameras = addCamera([], [{ kind: "table", pos: [0, 0, 0] }]);
    assert.equal(cameras.length, 1);
    assert.equal(cameras[0].pos[1], 1.6);
    assert.equal(cameras[0].focalMm, 35);
    assert.equal(setCameraFocal(cameras, cameras[0].id, 85)[0].focalMm, 85);
    assert.equal(setCameraFocal(cameras, cameras[0].id, 8)[0].focalMm, 12);
    assert.equal(setCameraFocal(cameras, cameras[0].id, 900)[0].focalMm, 300);
  });
});
