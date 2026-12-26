import assert from "node:assert/strict";
import test from "node:test";
import { editFromShots } from "../src/lib/montage/from-takes.ts";
import { DEFAULT_TAKE } from "../src/lib/render/take-graph.ts";

// Offline P2 design fixture. Exercise the existing assembler, without changing how
// old projects interpret a list of takes. The UI and persistence are still pending.
test("frontier · compare one shot at the same cut without consuming the other take", () => {
  const sequence = { id: "dawn", name: "Greenhouse at dawn" };
  const archive = ["entry", "a", "b", "exit"].map(id => ({
    id, line: id, video: id + ".mp4", settings: { ...DEFAULT_TAKE, seconds: 5 as const }, etat: "gardee" as const,
  }));
  const original = structuredClone(archive);
  const assemble = (middle: string[]) => editFromShots(sequence,
    [["entry"], middle, ["exit"]].map((takeIds, ordre) => ({
      id: "shot-" + ordre, name: "Shot " + ordre, sequenceId: sequence.id, takeIds, note: "", ordre,
    })), archive).video;
  const duration = (clips: ReturnType<typeof assemble>) => clips.reduce((s, v) => s + v.end - v.start, 0);

  // In existing projects a list is a sequence, not a stack of alternatives.
  assert.equal(duration(assemble(["a", "b"])), 20);
  const a = assemble(["a"]);
  const b = assemble(["b"]);
  assert.equal(duration(a), 15);
  assert.equal(duration(b), 15);
  assert.deepEqual(a.map(v => v.takeId), ["entry", "a", "exit"]);
  assert.deepEqual(b.map(v => v.takeId), ["entry", "b", "exit"]);
  assert.deepEqual([a[0], a[2]], [b[0], b[2]]);
  assert.deepEqual(assemble(["a"]), a);
  assert.deepEqual(archive, original);
});
