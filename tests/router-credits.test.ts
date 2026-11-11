import test from "node:test";
import assert from "node:assert/strict";
import { creditQuote, creditRoute, creditsGeste } from "../src/lib/router/catalog.ts";
import { ROUTER_BALANCE_URL, parseRouterPath, parseRouterSchemaPath, relayRouter } from "../src/lib/router/relay.ts";
import { INVALID_INPUT_MESSAGE, PROVIDER_ERROR_MESSAGE, filesForRoute, runRouterJob } from "../src/lib/router/run.ts";
import { INSUFFICIENT_CREDITS_MESSAGE, SUBSCRIPTION_REQUIRED_MESSAGE } from "../src/lib/render/subscription-required.ts";
import { RenderError } from "../src/lib/render/client.ts";
import { failView } from "../src/lib/render/fail.ts";
import { outilsPublics } from "../src/lib/outils/catalogue.ts";
import { gpuQueueEnabled } from "../src/lib/gpu-queue.ts";

test("the GPU queue stays off unless the build asks for it", () => {
  assert.equal(gpuQueueEnabled(undefined), false);
  assert.equal(gpuQueueEnabled(""), false);
  assert.equal(gpuQueueEnabled("on"), true);
});

test("Image rapide is Luma Photon Flash on the documented Router route", () => {
  const route = creditRoute("img-klein");
  assert.ok(route);
  assert.equal(route.model, "luma/photon-flash-1");
  assert.equal(route.delivery, "queue");
  assert.deepEqual(route.build({ prompt: "a red fox", aspect: "horizontal" }), { prompt: "a red fox", aspect_ratio: "16:9" });
  assert.equal(creditQuote("img-klein")?.credits, 0.57);
  assert.equal(creditsGeste("outil-img-klein"), true);
  assert.equal(creditsGeste("prise-plan"), false);
});

test("the credits catalogue shows Router tools and hides Tripo, Vidu and the GPU camera guide", () => {
  const ids = outilsPublics({ creditsOnly: true }).map(tool => tool.id);
  for (const id of ["img-klein", "img-flux3", "ret-finaliser", "vid-texte", "dec-saison", "vid-restyle", "son-voix"]) assert.ok(ids.includes(id), id);
  assert.equal(ids.includes("vid-veo"), false);
  for (const id of ["3d-tripo", "vid-vidu", "img-360", "son-musique-ouverte", "vid-genjutsu"]) assert.equal(ids.includes(id), false, id);
});

test("the relay only accepts studio model ids and never logs the key", async () => {
  assert.equal(parseRouterPath("/api/router/v2/models/luma/photon-flash-1/requests")?.upstream, "https://api.comfy.org/v2/models/luma/photon-flash-1/requests");
  assert.equal(parseRouterPath("/api/router/v2/models/tripo/v3"), null);
  assert.equal(parseRouterPath("/api/router/v2/models/fal/flux-3-max"), null);
  const logs: string[] = [];
  const original = console.info;
  console.info = (...args: unknown[]) => { logs.push(args.map(String).join(" ")); };
  try {
    const request = new Request("https://uttu-studio.app/api/router/v2/models/luma/photon-flash-1/requests", {
      method: "POST",
      headers: { origin: "https://uttu-studio.app", "x-api-key": "comfyui-secret-key", "content-type": "application/json" },
      body: JSON.stringify({ prompt: "fox" }),
    });
    let seenKey = "";
    const response = await relayRouter(request, async (input, init) => {
      seenKey = new Headers(init?.headers).get("x-api-key") ?? "";
      assert.equal(String(input), "https://api.comfy.org/v2/models/luma/photon-flash-1/requests");
      return new Response(JSON.stringify({ request_id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", status: "IN_QUEUE" }), { status: 201, headers: { "content-type": "application/json" } });
    });
    assert.equal(response.status, 201);
    assert.equal(seenKey, "comfyui-secret-key");
    assert.equal(logs.some(line => line.includes("comfyui-secret-key")), false);
  } finally {
    console.info = original;
  }
});

test("a queued job polls, then pulls the image, and a 402 credits error stays distinct from a subscription", async () => {
  const route = creditRoute("img-klein")!;
  const files = await filesForRoute(route, { prompt: "fox", aspect: "vertical" });
  const steps: string[] = [];
  const blob = await runRouterJob({
    route,
    files,
    wait: async () => {},
    call: async (path) => {
      steps.push(path);
      if (path.endsWith("/requests") && !path.includes("/requests/")) {
        return new Response(JSON.stringify({ request_id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", status: "IN_QUEUE" }), { status: 201, headers: { "content-type": "application/json" } });
      }
      if (path.endsWith("/status")) {
        return new Response(JSON.stringify({ status: steps.filter(item => item.endsWith("/status")).length > 1 ? "COMPLETED" : "IN_PROGRESS" }), { status: 200, headers: { "content-type": "application/json", "retry-after": "1" } });
      }
      return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { "content-type": "image/png", "x-comfy-credits-used": "0.57" } });
    },
  });
  assert.equal(blob.blob.size, 3);
  assert.equal(blob.credits, 0.57);
  assert.equal(failView(new RenderError("credits", INSUFFICIENT_CREDITS_MESSAGE)).message, INSUFFICIENT_CREDITS_MESSAGE);
  assert.equal(failView(new RenderError("subscription", SUBSCRIPTION_REQUIRED_MESSAGE)).message, SUBSCRIPTION_REQUIRED_MESSAGE);
  assert.notEqual(INSUFFICIENT_CREDITS_MESSAGE, SUBSCRIPTION_REQUIRED_MESSAGE);
});

test("a sign-in token is forwarded as Bearer, and a schema read keeps that credential", async () => {
  assert.equal(parseRouterSchemaPath("/api/router/v2/models/luma/photon-flash-1/openapi.json"), "https://api.comfy.org/v2/models/luma/photon-flash-1/openapi.json");
  assert.equal(parseRouterSchemaPath("/api/router/v2/models/tripo/v3/openapi.json"), null);
  const logs: string[] = [];
  const original = console.info;
  console.info = (...args: unknown[]) => { logs.push(args.map(String).join(" ")); };
  try {
    const request = new Request("https://uttu-studio.app/api/router/customers/balance", {
      headers: { origin: "https://uttu-studio.app", authorization: "Bearer firebase-id-token" },
    });
    let seen = "";
    const response = await relayRouter(request, async (input, init) => {
      seen = new Headers(init?.headers).get("authorization") ?? "";
      assert.equal(String(input), ROUTER_BALANCE_URL);
      return new Response(JSON.stringify({ amount_micros: 5083 }), { status: 200, headers: { "content-type": "application/json" } });
    });
    assert.equal(response.status, 200);
    assert.equal(seen, "Bearer firebase-id-token");
    const schema = new Request("https://uttu-studio.app/api/router/v2/models/ideogram/ideogram-4-5/openapi.json", {
      headers: { origin: "https://uttu-studio.app", authorization: "Bearer firebase-id-token" },
    });
    let schemaAuth = "";
    await relayRouter(schema, async (input, init) => {
      schemaAuth = new Headers(init?.headers).get("authorization") ?? "";
      assert.equal(String(input), "https://api.comfy.org/v2/models/ideogram/ideogram-4-5/openapi.json");
      return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
    });
    assert.equal(schemaAuth, "Bearer firebase-id-token");
    assert.equal(logs.some(line => line.includes("firebase-id-token")), false);
  } finally {
    console.info = original;
  }
});

test("provider_error and invalid_input stay on the tool, with a retry", async () => {
  const route = creditRoute("img-klein")!;
  const files = await filesForRoute(route, { prompt: "fox", aspect: "horizontal" });
  const provider = runRouterJob({
    route, files, wait: async () => {},
    call: async () => new Response(JSON.stringify({ error_type: "provider_error" }), { status: 502, headers: { "content-type": "application/json", "x-comfy-error-type": "provider_error" } }),
  });
  await assert.rejects(provider, (error: unknown) => error instanceof RenderError && error.message === PROVIDER_ERROR_MESSAGE);
  const invalid = runRouterJob({
    route, files, wait: async () => {},
    call: async () => new Response(JSON.stringify({ error_type: "invalid_input" }), { status: 400, headers: { "content-type": "application/json", "x-comfy-error-type": "invalid_input" } }),
  });
  await assert.rejects(invalid, (error: unknown) => error instanceof RenderError && error.message === INVALID_INPUT_MESSAGE);
  const providerView = failView(new RenderError("failed", PROVIDER_ERROR_MESSAGE));
  const invalidView = failView(new RenderError("invalid", INVALID_INPUT_MESSAGE));
  assert.equal(providerView.retry, true);
  assert.equal(invalidView.retry, true);
  assert.equal(providerView.message, PROVIDER_ERROR_MESSAGE);
  assert.equal(invalidView.message, INVALID_INPUT_MESSAGE);
});
