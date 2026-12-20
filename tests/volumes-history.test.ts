import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { historyCoalesce, historyOf, historyPush, historyRedo, historyUndo } from "../src/lib/volumes/history.ts";
import { acceptScene, type VolumeScene } from "../src/lib/volumes/schema.ts";
import { clearBlockout, readBlockout, writeBlockout } from "../src/lib/volumes/store.ts";

function scene(x: number): VolumeScene {
  return {
    label: "a room",
    night: false,
    volumes: [
      { id: "ground", name: "ground", kind: "ground", shape: "box", pos: [0, -0.2, 0], size: [4, 0.4, 4], rotY: 0 },
      { id: "table-1", name: "table", kind: "table", shape: "box", pos: [x, 0, 0], size: [1, 0.7, 1], rotY: 0 },
    ],
  };
}

function memory() {
  const bag = new Map<string, string>();
  return {
    getItem: (key: string) => bag.get(key) ?? null,
    setItem: (key: string, value: string) => { bag.set(key, value); },
    removeItem: (key: string) => { bag.delete(key); },
  };
}

describe("volume history", () => {
  it("pushes, undoes, redoes, and caps at 100", () => {
    let history = historyOf(scene(0));
    for (let step = 1; step <= 120; step += 1) history = historyPush(history, scene(step));
    assert.equal(history.past.length, 100);
    assert.equal(history.present.volumes[1].pos[0], 120);
    assert.equal(history.future.length, 0);
    const undone = historyUndo(history);
    assert.ok(undone);
    assert.equal(undone.present.volumes[1].pos[0], 119);
    const redone = historyRedo(undone);
    assert.ok(redone);
    assert.equal(redone.present.volumes[1].pos[0], 120);
    assert.equal(historyUndo(historyOf(scene(0))), null);
    assert.equal(historyRedo(historyOf(scene(0))), null);
    const same = historyOf(scene(1));
    assert.equal(historyPush(same, scene(1)), same);
  });

  it("coalesces a drag into one entry", () => {
    const start = historyPush(historyOf(scene(0)), scene(1));
    const dragged = historyCoalesce(historyCoalesce(start, scene(2)), scene(3));
    assert.equal(dragged.past.length, 1);
    assert.equal(dragged.present.volumes[1].pos[0], 3);
    const back = historyUndo(dragged);
    assert.ok(back);
    assert.equal(back.present.volumes[1].pos[0], 0);
  });

  it("round-trips a scene and rejects a corrupt record", () => {
    const store = memory();
    const file = { version: 1 as const, scene: scene(2), cameras: [], shots: [] };
    writeBlockout(store, file);
    const read = readBlockout(store.getItem("u-ttu-blockout-v1"));
    assert.deepEqual(read?.scene, file.scene);
    assert.equal(readBlockout("{"), null);
    assert.equal(readBlockout(JSON.stringify({ version: 1, scene: { label: "x" } })), null);
    assert.equal(readBlockout(JSON.stringify({ version: 2, scene: scene(0) })), null);
    const broken = acceptScene(JSON.stringify({ label: "a room", night: false, volumes: [] }));
    assert.equal(broken.ok, false);
    clearBlockout(store);
    assert.equal(readBlockout(store.getItem("u-ttu-blockout-v1")), null);
  });

  it("keeps an old scene valid and accepts a light and a wall opening", () => {
    const plain = acceptScene(JSON.stringify(scene(0)));
    assert.equal(plain.ok, true);
    const lit = acceptScene(JSON.stringify({
      ...scene(0),
      light: { preset: "dusk", azimuth: 255, altitude: 12 },
      volumes: [
        ...scene(0).volumes,
        { id: "wall-1", name: "Wall", kind: "wall", shape: "wall", pos: [0, 0, 1], size: [3.5, 2.4, 0.2], rotY: 0, openings: [{ kind: "door", at: 0.4, width: 0.9, height: 2.1, sill: 0 }] },
      ],
    }));
    assert.equal(lit.ok, true);
    if (lit.ok) {
      assert.equal(lit.scene.light?.preset, "dusk");
      assert.equal(lit.scene.volumes[2].openings?.[0].kind, "door");
    }
  });
});
