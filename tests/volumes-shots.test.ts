import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { acceptShots, moveShot, renameShot, type CinemaShot } from "../src/lib/volumes/shots.ts";

function shot(id: string): CinemaShot {
  return { id, cameraId: id, name: id, thumb: "" };
}

describe("shot list", () => {
  it("reorders and renames without dropping a shot", () => {
    const shots = [shot("a"), shot("b"), shot("c")];
    const moved = moveShot(shots, "a", 1);
    assert.deepEqual(moved.map(item => item.id), ["b", "a", "c"]);
    assert.deepEqual(moveShot(moved, "c", 1).map(item => item.id), ["b", "a", "c"]);
    assert.equal(renameShot(moved, "a", "wide")[1].name, "wide");
    assert.equal(acceptShots([{ ...shot("a"), extra: true }]).length, 0);
    assert.equal(acceptShots([shot("a")]).length, 1);
  });
});
