import test from "node:test";
import assert from "node:assert/strict";
import { convertTarget } from "../src/lib/workflow-import/convert-target.ts";
import { PURPOSE_GROUPS } from "../src/lib/workflow-import/schema.ts";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { EMPTY_REGISTER, NotValidatedError, type Register } from "../src/lib/workflow-import/validation.ts";

const ticked = (...names: string[]): Register => ({ version: 1, entries: names.map(name => ({ candidate: `template:${name}`, decision: "coché", date: "2026-11-23", fiche: "2026-11-23", sha: null })) });

const base = { templates: WORKFLOWS.map(item => item.template), ids: WORKFLOWS.map(item => item.id), groups: PURPOSE_GROUPS };
const known = { ...base, register: ticked("api_bria_fibo2_t2i", "3d_idol_image_to_gaussian_splat", "fresh_t") };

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

test("B7 lock: a template JD did not tick never converts, whatever the other arguments", () => {
  const args = ["--template", "api_bria_fibo2_t2i", "--to", "src/workflows/edit/bria-fibo2"];
  assert.throws(() => convertTarget(args, { ...base, register: EMPTY_REGISTER }), (error: unknown) => error instanceof NotValidatedError && /absent du registre/.test(error.message));
  const pending: Register = { version: 1, entries: [{ candidate: "template:api_bria_fibo2_t2i", decision: "en attente", date: "2026-11-23", fiche: "2026-11-23", sha: null }] };
  assert.throws(() => convertTarget(args, { ...base, register: pending }), /en attente le 2026-11-23/);
  const later: Register = { version: 1, entries: [...ticked("api_bria_fibo2_t2i").entries, { candidate: "template:api_bria_fibo2_t2i", decision: "écarté", date: "2026-11-30", fiche: "2026-11-30", sha: null }] };
  assert.throws(() => convertTarget(args, { ...base, register: later }), /écarté le 2026-11-30/);
  // A Router model ticked under the same name is not the template.
  const router: Register = { version: 1, entries: [{ candidate: "router:api_bria_fibo2_t2i", decision: "coché", date: "2026-11-23", fiche: "2026-11-23", sha: null }] };
  assert.throws(() => convertTarget(args, { ...base, register: router }), NotValidatedError);
  // Refreshing what is already imported needs no new tick.
  assert.deepEqual(convertTarget([], { ...base, register: EMPTY_REGISTER }), { kind: "existing" });
});
