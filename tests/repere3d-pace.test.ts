import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pace, phaseFromLoad } from "../src/lib/repere3d/pace.ts";

test("pace yields only after its budget, then starts the clock again", async () => {
  const clock = { at: 0 };
  let yielded = 0;
  const quiet = await pace(clock, 40, () => 10, async () => { yielded += 1; });
  assert.equal(quiet, false);
  assert.equal(yielded, 0);
  const loud = await pace(clock, 40, () => 50, async () => { yielded += 1; });
  assert.equal(loud, true);
  assert.equal(yielded, 1);
  assert.equal(clock.at, 50);
});

test("a cancelled 3D load is not reported as still loading", () => {
  assert.equal(phaseFromLoad("idle"), null);
  assert.equal(phaseFromLoad("ready"), "ready");
  assert.equal(phaseFromLoad("empty"), "empty");
  assert.equal(phaseFromLoad("fail"), "fail");
  const screen = readFileSync(new URL("../src/components/app/reperage/reperage-3d.tsx", import.meta.url), "utf8");
  assert.equal(screen.includes('result.state === "idle" ? "loading"'), false);
});
