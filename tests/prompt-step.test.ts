import assert from "node:assert/strict";
import { test } from "node:test";
import { promptUseForStep } from "../src/lib/sections/prompt-step.ts";

test("the prompt library follows the step, and finish receives none", () => {
  assert.equal(promptUseForStep(null), "cast");
  assert.equal(promptUseForStep("lora"), "cast");
  assert.equal(promptUseForStep("scene"), "set");
  assert.equal(promptUseForStep("prise"), "shoot");
  assert.equal(promptUseForStep("montage"), "shoot");
  assert.equal(promptUseForStep("finaliser"), null);
});
