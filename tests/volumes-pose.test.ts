import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { eyeHeight, sitNearChair, withPose } from "../src/lib/volumes/pose.ts";
import type { Volume, VolumeScene } from "../src/lib/volumes/schema.ts";
import { volumeRouterBody } from "../src/lib/volumes/text.ts";

function volume(partial: Partial<Volume> & Pick<Volume, "id" | "kind">): Volume {
  return { name: partial.kind, shape: "box", pos: [0, 0, 0], size: [0.5, 1.8, 0.4], rotY: 0, ...partial };
}

describe("mannequin pose", () => {
  it("puts standing eyes at 0.93 of the height and seated eyes at 1.20 m for 1.80 m", () => {
    assert.ok(Math.abs(eyeHeight(1.8, "stand") - 1.8 * 0.93) < 1e-9);
    assert.ok(Math.abs(eyeHeight(1.65, "walk") - 1.65 * 0.93) < 1e-9);
    assert.ok(Math.abs(eyeHeight(1.8, "sit") - 1.2) < 1e-9);
    assert.ok(Math.abs(eyeHeight(1.2, "point") - 1.2 * 0.93) < 1e-9);
  });

  it("sits a person on the nearest chair and faces that chair", () => {
    const chair = volume({ id: "chair", kind: "chair", pos: [1, 0, 0.2], size: [0.5, 0.9, 0.5], rotY: 1.2 });
    const far = volume({ id: "far", kind: "chair", pos: [4, 0, 4], rotY: 0 });
    const person = volume({ id: "person", kind: "person", pos: [1.4, 0, 0.2] });
    const sat = sitNearChair(person, [chair, far, person]);
    assert.equal(sat.pose, "sit");
    assert.deepEqual(sat.pos, [1, 0, 0.2]);
    assert.equal(sat.rotY, 1.2);
    const away = sitNearChair(volume({ id: "person", kind: "person", pos: [3, 0, 3] }), [chair]);
    assert.deepEqual(away.pos, [3, 0, 3]);
  });

  it("asks the text step for people facing opposite ways", () => {
    const scene: VolumeScene = {
      label: "a room",
      night: false,
      volumes: [volume({ id: "ground", kind: "ground", size: [4, 0.2, 4] })],
    };
    const body = volumeRouterBody("two people facing each other", scene);
    assert.match(body.instructions, /half a turn apart/);
    assert.match(body.instructions, /pose/);
  });
});
