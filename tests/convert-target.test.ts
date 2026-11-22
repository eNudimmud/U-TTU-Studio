import test from "node:test";
import assert from "node:assert/strict";
import { convertTarget } from "../src/lib/workflow-import/convert-target.ts";
import { PURPOSE_GROUPS } from "../src/lib/workflow-import/schema.ts";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";

const known = { templates: WORKFLOWS.map(item => item.template), ids: WORKFLOWS.map(item => item.id), groups: PURPOSE_GROUPS };

test("no argument keeps the old behaviour: every template that has a manifest", () => {
  assert.deepEqual(convertTarget([], known), { kind: "existing" });
});

test("a new template converts into its own folder before the manifest exists", () => {
  assert.deepEqual(convertTarget(["--template", "api_bria_fibo2_t2i", "--to", "src/workflows/edit/bria-fibo2"], known), {
    kind: "new", template: "api_bria_fibo2_t2i", folder: "src/workflows/edit/bria-fibo2", group: "edit", id: "bria-fibo2",
  });
  assert.equal(convertTarget(["--to", "src/workflows/3d/idol-splat/", "--template", "3d_idol_image_to_gaussian_splat"], known).kind, "new");
});

test("refusals: half the arguments, an imported template, a used id, a bad folder or group, a stray flag", () => {
  const first = WORKFLOWS[0];
  assert.throws(() => convertTarget(["--template", "x"], known), /usage/);
  assert.throws(() => convertTarget(["--template", first.template, "--to", "src/workflows/edit/fresh"], known), /already has a manifest/);
  assert.throws(() => convertTarget(["--template", "fresh_t", "--to", `src/workflows/${first.group}/${first.id}`], known), /already used/);
  assert.throws(() => convertTarget(["--template", "fresh_t", "--to", "src/workflows/edit"], known), /--to must be/);
  assert.throws(() => convertTarget(["--template", "fresh_t", "--to", "../etc/x/y"], known), /--to must be/);
  assert.throws(() => convertTarget(["--template", "fresh_t", "--to", "src/workflows/nope/x"], known), /unknown group/);
  assert.throws(() => convertTarget(["--template", "../x", "--to", "src/workflows/edit/x"], known), /template name/);
  assert.throws(() => convertTarget(["--template", "fresh_t", "--to", "src/workflows/edit/x", "--force"], known), /unknown argument/);
});
