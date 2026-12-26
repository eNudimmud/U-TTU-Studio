import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "../app/api/generate/handler.ts";

const host = "127.0.0.1:3000";
const origin = "http://" + host;
const key = "test-only";
const order = { scenario: "cinema", model: "flux31", prompt: " Plan large ", settings: { mode: "fast", aspect_ratio: "16:9" }, confirmedUsdMills: 15 };
const task = { id: "job", polling_url: "https://api.us1.bfl.ai/v1/get_result?id=job" };
const sample = "https://delivery.us1.bfl.ai/job.png?signature=secret";
const ready = { status: "Ready", result: { sample } };
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a9sAAAAASUVORK5CYII=", "base64");

function post(change = {}, headers = {}) {
  return new Request(origin + "/api/generate", {
    method: "POST", headers: { host, origin, "content-type": "application/json", ...headers },
    body: JSON.stringify({ ...order, ...change }),
  });
}

test("local status never reveals the key and nonlocal clients cannot submit", async () => {
  const status = (host: string) => handle(new Request(origin, { headers: { host } }), key);
  assert.deepEqual(await (await status(host)).json(), { local: true, configured: true });
  assert.deepEqual(await (await status("preview.example")).json(), { local: false, configured: false });
  let calls = 0;
  const never = async () => { calls++; throw new Error(); };
  assert.equal((await handle(post(), undefined, never)).status, 503);
  for (const headers of [{ host: "other" }, { origin: "https://evil.test" }, { "sec-fetch-site": "cross-site" }, { "content-type": "text/plain" }]) {
    assert.ok((await handle(post({}, headers), key, never)).status >= 400);
  }
  for (const change of [
    { model: "kling3" }, { scenario: "3d" }, { prompt: "   " }, { prompt: "x".repeat(33000) },
    { confirmedUsdMills: 0 }, { confirmedUsdMills: 30 }, { url: "https://evil.test" },
    { settings: { ...order.settings, mode: "quality" } }, { settings: { ...order.settings, prompt: "hidden" } },
  ]) assert.ok((await handle(post(change), key, never)).status >= 400);
  assert.equal(calls, 0);
});

test("one exact paid submission, provider polling and bounded PNG download without the key", async () => {
  const queue = [task, { status: "Pending" }, { status: "Reasoning" }, { status: "Generating" }, ready];
  const calls: Array<{ url: string; options: RequestInit }> = [];
  const response = await handle(post(), key, async (url, options = {}) => {
    calls.push({ url: String(url), options });
    return queue.length ? Response.json(queue.shift()) : new Response(png);
  }, 0);
  assert.equal(response.status, 200);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), png);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(calls.map(c => c.url), ["https://api.bfl.ai/v1/flux-3.1-image", ...Array(4).fill(task.polling_url), sample]);
  assert.equal(calls.filter(c => c.options.method === "POST").length, 1);
  assert.deepEqual(JSON.parse(String(calls[0].options.body)), {
    prompt: "Plan large", mode: "fast", aspect_ratio: "16:9", resolution: "1MP", grounding: "off", output_format: "png",
  });
  for (const { url, options } of calls) {
    assert.equal(options.redirect, "error");
    assert.equal(new Headers(options.headers).get("x-key"), url === sample ? null : key);
  }
});

test("refuses unexpected hosts, mismatched IDs, failed jobs and unsafe output without resubmission", async () => {
  for (const replies of [
    [{ ...task, polling_url: "https://api.bfl.ai.bad.test/v1/get_result?id=job" }],
    [{ ...task, polling_url: task.polling_url + "2" }],
    [task, { ...ready, id: "other" }], [task, { status: "Request Moderated" }], [task, { status: "Error" }],
    [task, { status: "Ready", result: { sample: "http://127.0.0.1/private" } }],
    [task, ready, "not a PNG"], [task, ready, new Response(new Uint8Array(13 * 1024 * 1024))],
    [new Response(key, { status: 401 })], [new Response(key, { status: 429 })], [new Response(key, { status: 402 })],
    [new Response(key, { status: 500 })], [task, new Response(key, { status: 503 })], [],
  ]) {
    let posts = 0, calls = 0;
    const count = replies.length;
    const result = await handle(post(), key, async (_, options) => {
      calls++;
      if (options?.method === "POST") posts++;
      const item = replies.shift();
      if (!item) throw new Error(key);
      return item instanceof Response ? item : Response.json(item);
    }, 0);
    assert.ok(!result.ok);
    assert.ok(calls <= Math.max(1, count));
    assert.equal(posts, 1);
    assert.doesNotMatch(await result.text(), /test-only|secret|https:/);
  }
});
