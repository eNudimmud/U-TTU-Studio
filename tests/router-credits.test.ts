import test from "node:test";
import assert from "node:assert/strict";
import { KLING_LIPSYNC_CREDITS, REFRAME_PER_SECOND, SYNC3_PER_SECOND, creditQuote, creditRoute, routeForRun } from "../src/lib/router/catalog.ts";
import { ROUTER_BALANCE_URL, parseRouterPath, parseRouterSchemaPath, relayRouter } from "../src/lib/router/relay.ts";
import { INVALID_INPUT_MESSAGE, PROVIDER_ERROR_MESSAGE, estimateCredits, filesForRoute, runQuickImage, runRouterJob } from "../src/lib/router/run.ts";
import { BUBBLE_DEFAULTS, bubbleQuote } from "../src/lib/creation/bubble-plan.ts";
import { firstMedia } from "../src/lib/router/media.ts";
import { applyLook, lookChoice } from "../src/lib/router/look.ts";
import { lookAnime } from "../src/lib/look/model.ts";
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

test("Photo image is Seedream 5.5, and Modify keeps the frame with the same model", () => {
  const photo = creditRoute("img-seedream");
  const edit = creditRoute("ret-modifier");
  assert.ok(photo && edit);
  assert.equal(photo.model, "byteplus/seedream-5-5-261028");
  assert.equal(photo.credits, 6.03);
  assert.deepEqual(photo.build({ prompt: "a poster", aspect: "horizontal", transparent: true }), {
    prompt: "a poster", size: "2048x1152", response_format: "b64_json", output_format: "png", watermark: false, background: "transparent",
  });
  assert.equal(edit.model, photo.model);
  assert.equal(edit.credits, 8.44);
  const body = edit.build({ prompt: "change the coat", aspect: "horizontal", image: "abc" });
  assert.equal(body.image, "data:image/png;base64,abc");
  assert.equal(body.size, "1.5K");
});

test("Quick image is GPT Image 2, and the duplicate card and Luma are off the relay", () => {
  const route = creditRoute("img-klein");
  assert.ok(route);
  assert.equal(route.model, "openai/gpt-image-2");
  assert.equal(route.delivery, "sync");
  assert.deepEqual(route.build({ prompt: "a red fox", aspect: "horizontal" }), { prompt: "a red fox", quality: "low", size: "1536x1024" });
  assert.equal(creditQuote("img-klein")?.credits, 1.5);
  assert.equal(creditRoute("img-luma"), null);
  assert.equal(creditRoute("img-gpt"), null);
  assert.equal(creditRoute("son-musique"), null);
  assert.equal(parseRouterPath("/api/router/v2/models/luma/photon-flash-1/requests"), null);
  assert.equal(parseRouterPath("/api/router/v2/models/pika/pika-music/requests"), null);
  assert.equal(bubbleQuote("image", 0, BUBBLE_DEFAULTS)?.credits, 1.5);
  assert.equal(bubbleQuote("image", 1, BUBBLE_DEFAULTS)?.credits, 8.44);
  assert.equal(bubbleQuote("image", 3, BUBBLE_DEFAULTS)?.credits, 13.26);
  assert.equal(bubbleQuote("video", 0, BUBBLE_DEFAULTS)?.credits, 22.65);
  assert.equal(bubbleQuote("video", 2, BUBBLE_DEFAULTS)?.credits, 105.5);
});

test("the credits catalogue shows Router tools and hides Tripo, Vidu and the GPU camera guide", () => {
  const ids = outilsPublics({ creditsOnly: true }).map(tool => tool.id);
  for (const id of ["img-klein", "img-flux3", "ret-finaliser", "vid-texte", "dec-saison", "vid-restyle", "son-voix", "vid-recadrer", "vid-levres"]) assert.ok(ids.includes(id), id);
  assert.equal(ids.includes("vid-veo"), false);
  assert.equal(ids.includes("img-gpt"), false);
  assert.equal(ids.includes("img-luma"), false);
  for (const id of ["3d-tripo", "vid-vidu", "img-360", "son-musique-ouverte", "vid-genjutsu", "son-musique"]) assert.equal(ids.includes(id), false, id);
});

test("Widen a video reframes on Router to the chosen frame, and lip sync quotes the published per-second rate", async () => {
  const widen = creditRoute("vid-recadrer");
  const lips = creditRoute("vid-levres");
  assert.ok(widen && lips);
  assert.equal(widen.model, "luma_2/ray-3.2");
  assert.equal(lips.model, "kling/videos-lip-sync");
  assert.equal(routeForRun("vid-recadrer", true)?.model, widen.model);
  assert.equal(routeForRun("vid-levres", true)?.model, lips.model);
  assert.equal(routeForRun("vid-wan", true), null);
  const wide = widen.build({ prompt: "", aspect: "vertical", ratio: "16:9", video: "AAAA", videoUrl: "data:video/mp4;base64,AAAA" });
  assert.equal(wide.type, "video_reframe");
  assert.equal(wide.aspect_ratio, "16:9");
  assert.equal((wide.source as { media_type: string }).media_type, "video/mp4");
  const square = widen.build({ prompt: "night", aspect: "horizontal", ratio: "1:1", video: "AAAA", videoUrl: "data:video/mp4;base64,AAAA" });
  assert.equal(square.aspect_ratio, "1:1");
  assert.equal(creditQuote("vid-recadrer"), null);
  assert.equal(creditQuote("vid-recadrer", { seconds: 5 })?.credits, Math.round(REFRAME_PER_SECOND * 5 * 100) / 100);
  assert.equal(creditQuote("vid-levres")?.credits, KLING_LIPSYNC_CREDITS);
  assert.equal(creditQuote("vid-levres-sync"), null);
  assert.equal(creditQuote("vid-levres-sync", { seconds: 5 })?.credits, Math.round(SYNC3_PER_SECOND * 5 * 100) / 100);
  const billed = Math.round(SYNC3_PER_SECOND * 6.92 * 100) / 100;
  assert.equal(creditQuote("vid-levres-sync", { seconds: 6.92 })?.credits, billed);
  assert.ok(Math.abs(billed - 277.7) < 0.05);
  const lipsBody = lips.build({ prompt: "", aspect: "horizontal", videoUrl: "data:video/mp4;base64,V", audioUrl: "data:audio/wav;base64,A" });
  assert.deepEqual(lipsBody.input, { mode: "audio2video", video_url: "data:video/mp4;base64,V", audio_url: "data:audio/wav;base64,A", audio_type: "url" });
  const quality = creditRoute("vid-levres-sync")!;
  assert.equal(quality.model, "synclabs/sync-3");
  assert.deepEqual(quality.build({ prompt: "", aspect: "horizontal", videoUrl: "data:video/mp4;base64,V", audioUrl: "data:audio/wav;base64,A" }).input, [{ type: "video", url: "data:video/mp4;base64,V" }, { type: "audio", url: "data:audio/wav;base64,A" }]);
  const echoed = { input: [{ type: "video", url: "data:video/mp4;base64,SOURCE" }], outputUrl: "https://cdn.example/out.mp4", status: "COMPLETED" };
  assert.equal(firstMedia(echoed), "https://cdn.example/out.mp4");
});

test("the relay only accepts studio model ids and never logs the key", async () => {
  assert.equal(parseRouterPath("/api/router/v2/models/openai/gpt-image-2/requests")?.upstream, "https://api.comfy.org/v2/models/openai/gpt-image-2/requests");
  assert.equal(parseRouterPath("/api/router/v2/models/tripo/v3"), null);
  assert.equal(parseRouterPath("/api/router/v2/models/fal/flux-3-max"), null);
  const logs: string[] = [];
  const original = console.info;
  console.info = (...args: unknown[]) => { logs.push(args.map(String).join(" ")); };
  try {
    const request = new Request("https://uttu-studio.app/api/router/v2/models/openai/gpt-image-2/requests", {
      method: "POST",
      headers: { origin: "https://uttu-studio.app", "x-api-key": "comfyui-secret-key", "content-type": "application/json" },
      body: JSON.stringify({ prompt: "fox" }),
    });
    let seenKey = "";
    const response = await relayRouter(request, async (input, init) => {
      seenKey = new Headers(init?.headers).get("x-api-key") ?? "";
      assert.equal(String(input), "https://api.comfy.org/v2/models/openai/gpt-image-2/requests");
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
  assert.equal(parseRouterSchemaPath("/api/router/v2/models/openai/gpt-image-2/openapi.json"), "https://api.comfy.org/v2/models/openai/gpt-image-2/openapi.json");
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

test("Quick image runs synchronous GPT Image 2 and does not call Luma", async () => {
  const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  assert.equal(firstMedia({ data: [{ b64_json: png }] })?.startsWith("data:image/png;base64,"), true);
  assert.equal(estimateCredits({ estimate: { amount: 0.00563, credits: 1.19 } }), 1.19);
  assert.equal(creditRoute("img-klein")?.credits, 1.5);
  const route = creditRoute("img-klein")!;
  const files = await filesForRoute(route, { prompt: "a red fox", aspect: "horizontal" });
  const order: string[] = [];
  const bodies: unknown[] = [];
  const done = await runQuickImage({
    files,
    wait: async () => {},
    call: async (path, init) => {
      order.push(path);
      bodies.push(JSON.parse(String(init?.body ?? "{}")));
      assert.equal(path, "/v2/models/openai/gpt-image-2");
      assert.equal(new Headers(init?.headers).get("x-uttu-pull"), "1");
      return new Response(Uint8Array.from([137, 80, 78, 71]), { status: 200, headers: { "content-type": "image/png" } });
    },
  });
  assert.deepEqual(order, ["/v2/models/openai/gpt-image-2"]);
  assert.deepEqual(bodies[0], { prompt: "a red fox", quality: "low", size: "1536x1024" });
  assert.equal(done.fellBack, false);
  assert.equal(done.blob.size, 4);
  const anime = applyLook(creditRoute("vid-texte")!, "a fox runs", lookAnime("theatrical"));
  assert.equal(anime.route.model, creditRoute("vid-texte")?.model);
  assert.match(anime.prompt, /cel shading/);
  const cinema = applyLook(creditRoute("img-klein")!, "a fox", null);
  assert.equal(cinema.route.model, "openai/gpt-image-2");
  assert.match(cinema.prompt, /cinematic/);
  assert.equal(lookChoice("vid-finaliser")?.anime.lost.includes("Real-ESRGAN"), true);
  const credits = runQuickImage({
    files, wait: async () => {},
    call: async () => new Response(JSON.stringify({ error_type: "insufficient_credits" }), { status: 402, headers: { "x-comfy-error-type": "insufficient_credits" } }),
  });
  await assert.rejects(credits, (error: unknown) => error instanceof RenderError && error.message === INSUFFICIENT_CREDITS_MESSAGE);
});
