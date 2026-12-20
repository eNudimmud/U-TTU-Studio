import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clampDistance, duplicateVolume, parseMetres, setFacing, setMetres, snapDegrees, snapPoint } from "../src/lib/volumes/precision.ts";
import type { Volume, VolumeScene } from "../src/lib/volumes/schema.ts";

function piece(partial: Partial<Volume> & Pick<Volume, "id" | "kind">): Volume {
  return {
    name: partial.kind,
    shape: "box",
    pos: [0, 0, 0],
    size: [1, 1, 1],
    rotY: 0,
    ...partial,
  };
}

function scene(volumes: Volume[]): VolumeScene {
  return { label: "a room", night: false, volumes };
}

describe("precise edits", () => {
  it("keeps the camera between 0.8 m and 60 m", () => {
    assert.equal(clampDistance(0.2), 0.8);
    assert.equal(clampDistance(12), 12);
    assert.equal(clampDistance(80), 60);
  });

  it("snaps a turn to 15 degrees and wraps", () => {
    assert.equal(snapDegrees(82, true), 75);
    assert.equal(snapDegrees(88, true), 90);
    assert.equal(snapDegrees(90, true), 90);
    assert.equal(snapDegrees(-15, true), 345);
    assert.equal(snapDegrees(7.2, false), 7.2);
  });

  it("clamps a dimension to 0.05–30 m and reads a comma", () => {
    assert.equal(parseMetres("2.40"), 2.4);
    assert.equal(parseMetres("2,40"), 2.4);
    assert.equal(parseMetres("0.01"), 0.05);
    assert.equal(parseMetres("40"), 30);
    assert.equal(parseMetres("2."), null);
    assert.equal(parseMetres(""), null);
  });

  it("snaps a drag to the 0.25 m grid", () => {
    const table = piece({ id: "table", kind: "table", pos: [0.12, 0, 0.4], size: [1, 0.7, 1] });
    assert.deepEqual(snapPoint(table, 0.12, 0.4, [], true), { x: 0, z: 0.5 });
    assert.deepEqual(snapPoint(table, 0.12, 0.4, [], false), { x: 0.12, z: 0.4 });
  });

  it("snaps a piece edge to a wall face within 0.15 m", () => {
    const wall = piece({ id: "wall", kind: "wall", pos: [2, 0, 0], size: [0.2, 2.4, 3] });
    const box = piece({ id: "box", kind: "box", size: [1, 1, 1] });
    const face = 2 - 0.1;
    const parked = snapPoint(box, face - 0.5 + 0.1, 0, [wall], false);
    assert.equal(parked.x, face - 0.5);
    const away = snapPoint(box, 0, 0, [wall], false);
    assert.equal(away.x, 0);
  });

  it("keeps a typed size and a duplicate on the floor", () => {
    const ground = piece({ id: "ground", kind: "ground", pos: [0, -0.1, 0], size: [4, 0.2, 4] });
    const table = piece({ id: "table", kind: "table", pos: [0.1, 0.4, 0], size: [1, 0.7, 1] });
    const sized = setMetres(scene([ground, table]), "table", "w", 2.4);
    const moved = setMetres(sized, "table", "x", 1);
    const turned = setFacing(moved, "table", 90, true);
    const copy = duplicateVolume(turned, "table", true);
    const tables = copy.volumes.filter(volume => volume.kind === "table");
    assert.equal(tables.length, 2);
    assert.equal(tables[0].size[0], 2.4);
    assert.equal(tables[0].pos[1], 0);
    assert.equal(tables[1].pos[1], 0);
    assert.ok(Math.abs(tables[0].rotY - Math.PI / 2) < 1e-6);
    assert.ok(Math.abs(tables[1].pos[0] - (tables[0].pos[0] + 0.5)) < 0.26);
  });
});
