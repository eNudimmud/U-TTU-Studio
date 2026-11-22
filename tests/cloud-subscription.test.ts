import test from "node:test";
import assert from "node:assert/strict";
import { relayRouter, ROUTER_SUBSCRIPTION_URL } from "../src/lib/router/relay.ts";
import {
  CLOUD_SUBSCRIPTION_PATH,
  classifySubscriptionResponse,
  createSubscriptionCache,
  probeCloudSubscription,
  probeCloudQueue,
  SUBSCRIPTION_TTL_MS,
  SUBSCRIPTION_WAIT_MS,
  bindUniverseAuth, runUniverseCheck, holdUniverse, cancelUniverseCheck, readUniverseGate,
} from "../src/lib/render/cloud-subscription.ts";
import { UNIVERSE_SUBSCRIPTION_MESSAGE } from "../src/lib/render/subscription-required.ts";

const STUDIO = "https://www.uttu-studio.app";

test("changing accounts or signing out cannot reuse another account's subscription", async () => {
  let account: string | null = "subscriber";
  bindUniverseAuth(async () => account ? { "x-api-key": account } : null);
  const seen: (string | null)[] = [];
  const fetchImpl: typeof fetch = async (_input, init) => {
    const key = new Headers(init?.headers).get("x-api-key");
    seen.push(key);
    return new Response(JSON.stringify({ is_active: key === "subscriber" }), { status: key ? 200 : 401 });
  };
  assert.equal(await runUniverseCheck(fetchImpl), "subscribed");
  assert.equal(await runUniverseCheck(fetchImpl), "subscribed");
  account = "credits-only";
  assert.equal(await runUniverseCheck(fetchImpl), "closed");
  account = "subscriber";
  assert.equal(await runUniverseCheck(fetchImpl), "subscribed");
  account = null;
  assert.equal(await runUniverseCheck(fetchImpl), "closed");
  assert.deepEqual(seen, ["subscriber", "credits-only", "subscriber", null]);
});

test("a GPU refusal invalidates an earlier active answer", async () => {
  bindUniverseAuth(async () => ({ "x-api-key": "revoked-account" }));
  let active = true;
  const fetchImpl: typeof fetch = async () => new Response(JSON.stringify({ is_active: active }));
  assert.equal(await runUniverseCheck(fetchImpl), "subscribed");
  holdUniverse("closed");
  active = false;
  assert.equal(await runUniverseCheck(fetchImpl), "closed");
});

test("leaving while a check is in flight keeps the tools open", async () => {
  bindUniverseAuth(async () => ({ "x-api-key": "slow-account" }));
  let finish!: (response: Response) => void;
  let started!: () => void;
  const pending = new Promise<void>(resolve => { started = resolve; });
  const check = runUniverseCheck(async () => { started(); return new Promise<Response>(resolve => { finish = resolve; }); });
  await pending;
  cancelUniverseCheck();
  finish(new Response(JSON.stringify({ is_active: false })));
  assert.equal(await check, "retry");
  assert.deepEqual(readUniverseGate(), { held: null, slow: false });
});

test("a token read failure offers a retry instead of rejecting the click", async () => {
  bindUniverseAuth(async () => { throw new Error("expired token"); });
  assert.equal(await runUniverseCheck(async () => { throw new Error("must not fetch"); }), "retry");
  assert.deepEqual(readUniverseGate(), { held: "retry", slow: false });
});

test("an active subscription is the only open answer", () => {
  assert.equal(classifySubscriptionResponse(200, { is_active: true }), "subscribed");
  assert.equal(classifySubscriptionResponse(200, { is_active: false, subscription_tier: "FREE" }), "closed");
  assert.equal(classifySubscriptionResponse(200, {}), "retry");
  assert.equal(classifySubscriptionResponse(401, { message: "No Authorization header found" }), "closed");
  assert.equal(classifySubscriptionResponse(403, {}), "closed");
  assert.equal(classifySubscriptionResponse(500, { is_active: true }), "retry");
  assert.equal(classifySubscriptionResponse(402, { error: { type: "subscription_required" } }), "retry");
});

test("the session cache answers repeat clicks and expires", async () => {
  const cache = createSubscriptionCache();
  let calls = 0;
  const fetchImpl: typeof fetch = async (input, init) => {
    calls += 1;
    assert.equal(String(input), CLOUD_SUBSCRIPTION_PATH);
    assert.equal(init?.method, "GET");
    return new Response(JSON.stringify({ is_active: true }), { status: 200, headers: { "content-type": "application/json" } });
  };
  const headers = { authorization: "Bearer firebase-id-token" };
  assert.equal(await probeCloudSubscription({ fetch: fetchImpl, now: 1_000, cache, headers }), "subscribed");
  assert.equal(await probeCloudSubscription({ fetch: fetchImpl, now: 1_000 + SUBSCRIPTION_TTL_MS - 1, cache, headers }), "subscribed");
  assert.equal(calls, 1);
  assert.equal(await probeCloudSubscription({ fetch: fetchImpl, now: 1_000 + SUBSCRIPTION_TTL_MS, cache, headers }), "subscribed");
  assert.equal(calls, 2);
});

test("a credits-only account is cached closed, and a failed check is not", async () => {
  const cache = createSubscriptionCache();
  const seen: string[] = [];
  const fetchImpl: typeof fetch = async (input) => {
    seen.push(String(input));
    if (seen.length === 1) return new Response(JSON.stringify({ is_active: false }), { status: 200 });
    throw new Error("offline");
  };
  const headers = { "x-api-key": "comfyui-test-key-0001" };
  assert.equal(await probeCloudSubscription({ fetch: fetchImpl, now: 5_000, cache, headers }), "closed");
  assert.equal(await probeCloudSubscription({ fetch: fetchImpl, now: 5_100, cache, headers }), "closed");
  assert.deepEqual(seen, [CLOUD_SUBSCRIPTION_PATH]);
  const fresh = createSubscriptionCache();
  assert.equal(await probeCloudSubscription({ fetch: fetchImpl, now: 9_000, cache: fresh, headers }), "retry");
  assert.equal(await probeCloudSubscription({ fetch: fetchImpl, now: 9_100, cache: fresh, headers }), "retry");
  assert.equal(seen.length, 3);
  assert.equal(fresh.get(9_100), null);
});

test("a visitor who is not signed in still asks, and 401 stays closed", async () => {
  let calls = 0;
  const fetchImpl: typeof fetch = async () => {
    calls += 1;
    return new Response(JSON.stringify({ message: "No Authorization header found" }), { status: 401 });
  };
  const cache = createSubscriptionCache();
  assert.equal(await probeCloudSubscription({ fetch: fetchImpl, now: 1, cache, headers: null }), "closed");
  assert.equal(await probeCloudSubscription({ fetch: fetchImpl, now: 2, cache, headers: null }), "closed");
  assert.equal(calls, 2);
  const open: typeof fetch = async () => new Response(JSON.stringify({ is_active: true }), { status: 200 });
  assert.equal(await probeCloudSubscription({ fetch: open, now: 3, cache: createSubscriptionCache(), headers: null }), "subscribed");
});

test("an anonymous subscription read is not subscribed, and the browser never sees a 401", async () => {
  const logs: string[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => { logs.push(args.map(String).join(" ")); };
  let upstream = 0;
  try {
    const response = await relayRouter(new Request(`${STUDIO}${CLOUD_SUBSCRIPTION_PATH}`, {
      headers: { origin: STUDIO },
    }), async () => {
      upstream += 1;
      return new Response(JSON.stringify({ message: "No Authorization header found" }), { status: 401, headers: { "content-type": "application/json" } });
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "application/json");
    assert.deepEqual(JSON.parse(await response.text()), { is_active: false });
    assert.equal(upstream, 0);
    assert.deepEqual(logs, []);
  } finally {
    console.error = original;
  }
});

test("a signed-in 401 on the subscription read stays closed without forwarding that status", async () => {
  const response = await relayRouter(new Request(`${STUDIO}${CLOUD_SUBSCRIPTION_PATH}`, {
    headers: { origin: STUDIO, "x-api-key": "comfyui-test-key-0001" },
  }), async () => new Response(JSON.stringify({ message: "Unauthorized" }), { status: 401, headers: { "content-type": "application/json" } }));
  assert.equal(response.status, 200);
  assert.deepEqual(JSON.parse(await response.text()), { is_active: false });
  const forbidden = await relayRouter(new Request(`${STUDIO}${CLOUD_SUBSCRIPTION_PATH}`, {
    headers: { origin: STUDIO, authorization: "Bearer firebase-id-token" },
  }), async () => new Response("no", { status: 403 }));
  assert.equal(forbidden.status, 200);
  assert.deepEqual(JSON.parse(await forbidden.text()), { is_active: false });
});

test("the relay GETs the customer subscription status and refuses a prompt", async () => {
  assert.equal(SUBSCRIPTION_WAIT_MS, 300);
  const logs: string[] = [];
  const original = console.info;
  console.info = (...args: unknown[]) => { logs.push(args.map(String).join(" ")); };
  try {
    let seen = "";
    let method = "";
    const response = await relayRouter(new Request(`${STUDIO}${CLOUD_SUBSCRIPTION_PATH}`, {
      headers: { origin: STUDIO, authorization: "Bearer firebase-id-token" },
    }), async (input, init) => {
      seen = String(input);
      method = init?.method ?? "GET";
      assert.equal(new Headers(init?.headers).get("authorization"), "Bearer firebase-id-token");
      return new Response(JSON.stringify({ is_active: true }), { status: 200, headers: { "content-type": "application/json" } });
    });
    assert.equal(response.status, 200);
    assert.equal(seen, ROUTER_SUBSCRIPTION_URL);
    assert.equal(method, "GET");
    assert.equal(JSON.parse(await response.text()).is_active, true);
    let posted = false;
    const refused = await relayRouter(new Request(`${STUDIO}${CLOUD_SUBSCRIPTION_PATH}`, {
      method: "POST",
      headers: { origin: STUDIO, authorization: "Bearer firebase-id-token" },
      body: JSON.stringify({ prompt: {} }),
    }), async () => { posted = true; return new Response("no"); });
    assert.equal(refused.status, 405);
    assert.equal(posted, false);
    assert.equal(logs.some(line => line.includes("firebase-id-token")), false);
    assert.match(UNIVERSE_SUBSCRIPTION_MESSAGE, /modèles GPU dédiés/);
    assert.equal(/modèle standard|acheter|premium/i.test(UNIVERSE_SUBSCRIPTION_MESSAGE), false);
  } finally {
    console.info = original;
  }
});

test("imported workflows ask the Cloud queue first: Comfy's real answer for a credits-only account is closed", async () => {
  const seen: string[] = [];
  // The body Comfy returned on 22.11.2026 for an account with credits and an ended plan.
  const fetchImpl: typeof fetch = async (input, init) => {
    seen.push(`${init?.method} ${String(input)} ${new Headers(init?.headers).get("x-api-key")}`);
    return new Response(JSON.stringify({ has_fund: true, is_active: false, is_edu: false }), { status: 200 });
  };
  assert.equal(await probeCloudQueue({ "x-api-key": "credits-only" }, fetchImpl), "closed");
  assert.deepEqual(seen, [`GET ${CLOUD_SUBSCRIPTION_PATH} credits-only`]);
  // Never cached: a plan started a second ago is seen on the next press.
  const open: typeof fetch = async () => new Response(JSON.stringify({ is_active: true }), { status: 200 });
  assert.equal(await probeCloudQueue({ "x-api-key": "credits-only" }, open), "subscribed");
  // No link: closed without a request. A dead network: retry, never a yes.
  let calls = 0;
  assert.equal(await probeCloudQueue(null, async () => { calls += 1; return new Response("{}"); }), "closed");
  assert.equal(calls, 0);
  assert.equal(await probeCloudQueue({ authorization: "Bearer t" }, async () => { throw new Error("offline"); }), "retry");
});
