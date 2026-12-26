import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parseRegistry, profile, registry, revision, specialists, type Profile } from "../registry/index.ts";
import { matrix } from "../registry/matrix.ts";
import { describeControls, inspectIntent, unchangedApproval, type Quote } from "../registry/selection.ts";
import { feeds, observe, scan } from "../registry/watch.ts";

function get(id: string) {
  const p = registry.find(p => p.id === id);
  assert.ok(p, id);
  return p;
}

test("frontier · generated documentation is current and profiles remain research only", async () => {
  assert.equal(await readFile(new URL("../registry/README.md", import.meta.url), "utf8"), matrix());
  assert.equal(new Set(registry.map(p => p.id)).size, registry.length);
  assert.ok(registry.every(p => !p.lastSuccess && !p.tests.length &&
    ["DOCUMENTED", "DISCOVERED", "UNAVAILABLE", "DEPRECATED"].includes(p.status)));
  assert.ok(specialists.includes(get("wan22-animate")));
  assert.ok(specialists.includes(get("hy3d-21")));
  assert.equal(get("kling-image40").apiId, null);
  assert.equal(get("flux2-klein-local").pricing, null);
});

test("frontier · malformed, duplicated or invented evidence cannot promote a profile", () => {
  const p = get("kling45");
  assert.throws(() => parseRegistry([p, p]));
  for (const patch of [
    { status: "LIVE" }, { checked: "2026-02-30" }, { sources: ["http://localhost"] },
    { lastSuccess: "2026-12-26" }, { alternatives: ["unknown"] }, { capabilities: ["imaginary"] },
    { status: "API_VERIFIED" }, { status: "TESTED" }, { status: "PRODUCTION_READY" },
    { pricingUSD: 0 }, { sources: [] }, { alternatives: [p.id] },
  ]) assert.throws(() => parseRegistry([{ ...p, ...patch }]));
});

test("frontier · routes do not inherit capabilities, availability or controls", () => {
  assert.notEqual(get("seedance-26").apiId, get("doubao-26").apiId);
  assert.equal(get("veo31-preview").status, "UNAVAILABLE");
  assert.equal(get("veo31-cloud").status, "DOCUMENTED");
  assert.equal(get("h3-max").resolutions?.includes("2K"), false);
  const layers = describeControls(get("seedream-55"));
  assert.equal(layers.editable, false);
  assert.deepEqual(layers.parameters, ["max_images"]);
  assert.ok(layers.panels.some(x => x.controls.includes("layers")));
  assert.ok(!describeControls(get("seedance-25")).panels.some(x => x.controls.includes("layers")));
  assert.notDeepEqual(get("flux2-klein-api").parameters, get("flux31-mcp").parameters);
});

test("frontier · reject mutually exclusive inputs even when both are documented", () => {
  const query = { project: "cgi", operation: "image-3d", output: "mesh", id: "hy3d-36" };
  assert.equal(inspectIntent({ ...query, inputs: ["image"] }).candidates.length, 1);
  const mixed = inspectIntent({ ...query, inputs: ["image", "text"] });
  assert.equal(mixed.candidates.length, 0);
  assert.ok(mixed.excluded[0].reasons.includes("entrées incompatibles"));
});

const request = { project: "advertising", operation: "layers", inputs: ["image"], output: "image" };
test("frontier · exact operation, intent and provider lock with no automatic decision", () => {
  const sorted = inspectIntent({ ...request, art: ["segmentation"] });
  assert.equal(sorted.candidates[0].id, "banana-3");
  assert.equal(sorted.selected, null);
  const local = inspectIntent({ ...request, localOnly: true });
  assert.deepEqual(local.candidates.map(p => p.id), ["ming02-layer"]);
  assert.equal(inspectIntent({ ...request, provider: "Google Cloud" }).candidates.length, 0);
  assert.equal(inspectIntent({ ...request, id: "sora-api" }).candidates.length, 0);
  assert.equal(inspectIntent({ ...request, id: "missing" }).candidates.length, 0);
  assert.throws(() => inspectIntent({ ...request, private: true }));
});

test("frontier · fail closed on price, rights, references, time or unavailable control", () => {
  for (const constraint of [{ commercial: true }, { maxLatencyMs: 5000 }, { references: 100 },
    { controls: ["motion"] }, { budget: { currency: "CHF", maxMinor: 100 } }]) {
    assert.equal(inspectIntent({ ...request, ...constraint }).candidates.length, 0);
  }
  const hero = { project: "character", operation: "image-edit", output: "image",
    id: "flux2-klein-api", inputs: ["image"] };
  assert.equal(inspectIntent({ ...hero, references: 4 }).candidates.length, 1);
  assert.equal(inspectIntent({ ...hero, references: 5 }).candidates.length, 0);
  const p = get("h3");
  for (const status of ["UNAVAILABLE", "DEPRECATED", "DEGRADED", "DISCOVERED"] as const) {
    const result = inspectIntent({ project: "cinema", operation: "i2v", output: "video" }, [{ ...p, status }]);
    assert.equal(result.candidates.length, 0);
  }
});

function synthetic(): Profile {
  const kinds = ["contract", "generation", "regression", "approval", "rollback"];
  return profile.parse({
    ...get("flux2-klein-api"), id: "fixture", name: "Fixture", provider: "Offline",
    status: "PRODUCTION_READY", maturity: "stable", version: "test", lastSuccess: "2026-12-26",
    privacy: "fixture", commercialRights: "permitted", geography: "test", license: "fixture",
    tests: kinds.map(kind => ({ kind, date: "2026-12-26", evidence: "test only", result: "pass", version: "test" })),
  });
}
test("frontier · expired or modified quote requires a new confirmation even for a tested route", () => {
  const p = synthetic();
  const now = Date.parse("2026-12-26T12:00:00Z");
  const q: Quote = { id: p.id, provider: p.provider, version: "test", method: p.method, apiId: p.apiId!,
    destination: "fixture", registry: revision, requestId: "a", currency: "CHF", totalMinor: 85,
    expires: "2026-12-26T12:01:00Z" };
  assert.ok(unchangedApproval(p, q, q, now));
  assert.ok(!unchangedApproval({ ...p, status: "DEGRADED" }, q, q, now));
  assert.ok(!unchangedApproval(p, q, q, now + 60_000));
  for (const patch of [{ totalMinor: 84 }, { totalMinor: 86 }, { currency: "USD" }, { requestId: "b" },
    { apiId: "changed" }, { destination: "elsewhere" }, { version: "next" }, { provider: "other" },
    { method: "weights" }, { id: "other" }, { registry: "new" }]) {
    assert.equal(unchangedApproval(p, q, { ...q, ...patch }, now), false);
  }
  const intent = { project: "anime", operation: "t2i", output: "image", budget: { currency: "CHF", maxMinor: 85 } };
  assert.equal(inspectIntent(intent, [p], [q], now).candidates.length, 1);
  assert.equal(inspectIntent(intent, [p], [q, q], now).candidates.length, 0);
  assert.equal(inspectIntent(intent, [p], [{ ...q, totalMinor: 86 }], now).candidates.length, 0);
  assert.throws(() => profile.parse({ ...p, version: "next" }));
  assert.throws(() => profile.parse({ ...p, tests: p.tests.slice(0, -1) }));
  assert.throws(() => profile.parse({ ...p, tests: [...p.tests, { ...p.tests[0], result: "fail" }] }));
});

const source = feeds[0];
const sample = "Release notes for testing the public model catalogue.\nNew model price 2.";
const page = (content: string) => async () => new Response(content, { headers: { ETag: '"v1"' } });
test("frontier · allowlist, no credentials or redirects, conditional GET, no activation", async () => {
  assert.equal(new Set(feeds.map(f => f.url)).size, feeds.length);
  assert.ok(feeds.every(f => f.url.startsWith("https://")));
  await assert.rejects(observe({ ...source, url: "https://example.invalid" as typeof source.url },
    undefined, async () => assert.fail("network forbidden")));
  const base = await observe(source, undefined, page(sample));
  assert.equal(base.event?.kind, "baseline");
  const same = await observe(source, base.next, async (url, init) => {
    assert.equal(url, source.url);
    assert.equal(init?.credentials, "omit");
    assert.equal(init?.redirect, "error");
    assert.equal(init?.method, "GET");
    assert.equal(new Headers(init?.headers).get("If-None-Match"), '"v1"');
    return new Response(null, { status: 304 });
  });
  assert.equal(same.event, null);
  const diff = await observe(source, same.next, page(sample.replace("2.", "3.")));
  assert.equal(diff.event?.kind, "proposal");
  assert.equal(diff.event?.activate, false);
  assert.match(JSON.stringify(diff.event), /New model price 3/);
  assert.equal((await observe(source, diff.next, page(sample.replace("2.", "3.")))).event, null);
});

test("frontier · failure, challenge and oversize preserve the last good observation", async () => {
  const base = await observe(source, undefined, page(sample));
  for (const fetcher of [async () => new Response(null, { status: 503 }),
    async () => { throw Error("private diagnostic"); }, page("x".repeat(2_000_001)),
    page("Verify you are human. " + sample), page(""),
    async () => new Response("<html><title>" + sample + "</title></html>", { headers: { "content-type": "text/html" } })]) {
    const failed = await observe(source, base.next, fetcher);
    assert.equal(failed.event?.kind, "source-error");
    assert.equal(failed.next, base.next);
    assert.doesNotMatch(JSON.stringify(failed), /private diagnostic/);
  }
});

test("frontier · incremental local journal survives restart and never edits the registry", async () => {
  const dir = await mkdtemp(join(tmpdir(), "frontier-"));
  const before = JSON.stringify(registry);
  try {
    assert.equal((await scan(dir, page(sample), [source])).baseline, 1);
    assert.equal((await scan(dir, page(sample), [source])).unchanged, 1);
    assert.equal((await scan(dir, page(sample + " New SDK"), [source])).proposal, 1);
    const lines = (await readFile(join(dir, "review.jsonl"), "utf8")).trim().split("\n");
    assert.deepEqual(lines.map(l => JSON.parse(l).kind), ["baseline", "proposal"]);
    assert.equal(JSON.stringify(registry), before);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
