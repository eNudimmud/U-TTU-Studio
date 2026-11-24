import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { creditQuote, creditRoute, finishVideoTarget, standardFallbackTool } from "../src/lib/router/catalog.ts";
import { estimateCredits } from "../src/lib/router/estimate.ts";
import { CONTENT_POLICY_MESSAGE, FILE_TOO_LARGE, NOT_ENABLED_MESSAGE } from "../src/lib/router/errors.ts";
import { ROUTER_INLINE_MAX, filesForRoute, runRouterJob } from "../src/lib/router/run.ts";
import { firstMedia } from "../src/lib/router/media.ts";
import { relayRouter } from "../src/lib/router/relay.ts";
import { proxyComfy } from "../src/lib/comfy-proxy.ts";
import { createRenderClient, RenderError } from "../src/lib/render/client.ts";
import { SUBSCRIPTION_REQUIRED_MESSAGE, isSubscriptionRequiredType } from "../src/lib/render/subscription-required.ts";
import { failView } from "../src/lib/render/fail.ts";
import { creationQuoteUniverse } from "../src/lib/look/universe-plan.ts";
import { gesteParId, gesteVisible } from "../src/lib/workflows/registre.ts";
import { outilsPublics } from "../src/lib/outils/catalogue.ts";
import { vignette, vignetteAnimee } from "../src/lib/outils/vignettes.ts";
import { planUpload } from "../src/lib/render/prepare-upload.ts";

const STUDIO = "https://www.uttu-studio.app";
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

test("payment_required is a subscription refusal on the key path and the Bearer path", async () => {
  assert.equal(isSubscriptionRequiredType("PAYMENT_REQUIRED"), true);
  assert.equal(isSubscriptionRequiredType("payment_required"), true);
  const body = JSON.stringify({ error: { type: "PAYMENT_REQUIRED", message: "Subscription or credits required to queue workflows" } });
  const fetchImpl: typeof fetch = async () => new Response(body, { status: 402, headers: { "content-type": "application/json" } });
  const key = createRenderClient({ auth: { kind: "key", key: "k".repeat(24) }, fetch: fetchImpl });
  await assert.rejects(() => key.submit({ a: { class_type: "SaveImage", inputs: {} } }, "c"), (error: unknown) =>
    error instanceof RenderError && error.code === "subscription" && error.message === SUBSCRIPTION_REQUIRED_MESSAGE);
  const bearer = createRenderClient({ auth: { kind: "session", token: async () => "firebase-id-token-value" }, fetch: fetchImpl });
  await assert.rejects(() => bearer.submit({ a: { class_type: "SaveImage", inputs: {} } }, "c"), (error: unknown) =>
    error instanceof RenderError && error.code === "subscription");
  const prompt402 = async (headers: Record<string, string>) => {
    const response = await proxyComfy(new Request(`${STUDIO}/api/prompt`, {
      method: "POST",
      headers,
      body: "{}",
    }), async () => new Response(body, { status: 402, headers: { "content-type": "application/json" } }));
    assert.equal(response?.headers.get("x-comfy-error-type"), "subscription_required");
  };
  await prompt402({ origin: STUDIO, "content-type": "application/json", "x-api-key": "comfyui-secret-key" });
  await prompt402({ origin: STUDIO, "content-type": "application/json", authorization: "Bearer firebase-id-token-value" });
});

test("the GPU quote applies only to a chosen Anime or Cinema universe", () => {
  assert.equal(creationQuoteUniverse({ picked: null, animeLook: false }), null);
  assert.equal(creationQuoteUniverse({ picked: "anime", animeLook: false }), "anime");
  assert.equal(creationQuoteUniverse({ picked: "cinema", animeLook: false }), "cinema");
  assert.equal(creationQuoteUniverse({ picked: null, animeLook: true }), "anime");
  assert.equal(creationQuoteUniverse({ picked: "cinema", animeLook: true }), "anime");
});

test("Nano Banana and Veo JSON become the media bytes", async () => {
  const gemini = firstMedia({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: PNG } }] } }] });
  assert.equal(gemini, `data:image/png;base64,${PNG}`);
  const veo = firstMedia({ response: { videos: [{ bytesBase64Encoded: PNG, mimeType: "video/mp4" }] } });
  assert.equal(veo, `data:video/mp4;base64,${PNG}`);
  const pulled = await relayRouter(new Request(`${STUDIO}/api/router/v2/models/vertexai/gemini-nano-banana-2.1/requests/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee/file`, {
    headers: { origin: STUDIO, "x-api-key": "k".repeat(24) },
  }), async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: PNG } }] } }] }), {
    status: 200, headers: { "content-type": "application/json" },
  }));
  assert.equal(pulled.headers.get("content-type"), "image/png");
  assert.ok((await pulled.arrayBuffer()).byteLength > 10);
});

test("estimateCredits reads max_amount_cents, and a short voice quote follows the character rate", () => {
  assert.equal(estimateCredits({ estimate: { max_amount_cents: 0.7386 } }), 1.56);
  assert.equal(estimateCredits({ estimate: { credits: 1.19, max_amount_cents: 9 } }), 1.19);
  const voice = "x".repeat(133);
  assert.equal(creditQuote("son-voix", { prompt: voice })?.credits, 3.21);
});

test("Wan, Seedance and Ideogram bodies match the probes", () => {
  const wan = creditRoute("vid-wan")!.build({ prompt: "run", aspect: "vertical", image: "abc", mime: "image/png" });
  assert.deepEqual((wan.input as { media: unknown }).media, [{ type: "first_frame", url: "data:image/png;base64,abc" }]);
  assert.equal(JSON.stringify(wan).includes("img_url"), false);
  assert.equal((wan.parameters as { ratio: string }).ratio, "9:16");
  const seedance = creditRoute("vid-seedance")!.build({ prompt: "run", aspect: "horizontal", image: "abc" });
  assert.equal("ratio" in seedance, false);
  const bare = creditRoute("vid-seedance")!.build({ prompt: "run", aspect: "horizontal" });
  assert.equal(bare.ratio, "16:9");
  const ideogram = creditRoute("img-ideogram")!.build({ prompt: "poster", aspect: "vertical" });
  assert.equal("size" in ideogram, false);
  assert.equal(ideogram.magic_prompt, "off");
});

test("not_enabled is not a sign-in error, and content policy names the refusal", async () => {
  const route = creditRoute("son-voix")!;
  const files = await filesForRoute(route, { prompt: "a piano" });
  await assert.rejects(runRouterJob({
    route, files, wait: async () => {},
    call: async () => new Response(JSON.stringify({ error: { type: "not_enabled" } }), { status: 403, headers: { "content-type": "application/json" } }),
  }), (error: unknown) => error instanceof RenderError && error.message === NOT_ENABLED_MESSAGE);
  const view = failView(new RenderError("invalid", NOT_ENABLED_MESSAGE));
  assert.equal(view.reconnect, false);
  assert.equal(view.message, NOT_ENABLED_MESSAGE);
  await assert.rejects(runRouterJob({
    route, files, wait: async () => {},
    call: async () => new Response(JSON.stringify({ error_type: "content_policy_violation" }), { status: 400, headers: { "content-type": "application/json" } }),
  }), (error: unknown) => error instanceof RenderError && error.message === CONTENT_POLICY_MESSAGE);
  assert.equal(failView(new RenderError("invalid", CONTENT_POLICY_MESSAGE)).message.includes("Rien"), false);
});

test("a body over the Vercel cap is refused before it is sent, and an https URL stays small", async () => {
  const route = creditRoute("vid-restyle")!;
  const heavy = new Blob([new Uint8Array(ROUTER_INLINE_MAX + 1)], { type: "video/mp4" });
  await assert.rejects(filesForRoute(route, { prompt: "snow", video: heavy }), (error: unknown) =>
    error instanceof RenderError && error.message === FILE_TOO_LARGE);
  await assert.rejects(runRouterJob({
    route, files: { prompt: "snow", aspect: "horizontal", video: "aa" }, wait: async () => {},
    call: async () => new Response("payload", { status: 413 }),
  }), (error: unknown) => error instanceof RenderError && error.message === FILE_TOO_LARGE);
  const linked = await filesForRoute(route, { prompt: "snow", videoUrl: "https://cdn.example/clip.mp4" });
  const body = route.build(linked);
  assert.equal(body.video, "https://cdn.example/clip.mp4");
  assert.ok(JSON.stringify(body).length < 500);
  const plan = planUpload({ bytes: 4_000_000, type: "video/mp4", width: 1280, height: 720, seconds: 5, fps: 24, hasAudio: false }, { kind: "video" }, "relay", ROUTER_INLINE_MAX);
  assert.equal(plan.action, "video");
});

test("Finish video asks above the source, and the chosen frame is sent where the model accepts it", () => {
  assert.equal(finishVideoTarget(undefined), "1080p");
  assert.equal(finishVideoTarget(720), "1080p");
  assert.equal(finishVideoTarget(1080), "2k");
  assert.equal(creditQuote("vid-finaliser", { seconds: 5 })?.credits, 25.32);
  assert.equal(creditQuote("vid-finaliser", { seconds: 5, sourceHeight: 480 })?.credits, 25.32);
  const finish = creditRoute("vid-finaliser")!.build({ prompt: "", aspect: "horizontal", video: "aa", sourceHeight: 720 });
  assert.equal(finish.target_resolution, "1080p");
  assert.equal(creditRoute("img-klein")!.build({ prompt: "fox", aspect: "vertical" }).size, "1024x1536");
  assert.equal(creditRoute("img-seedream")!.build({ prompt: "fox", aspect: "vertical" }).size, "1152x2048");
  assert.equal(creditRoute("img-seedream")!.build({ prompt: "fox", aspect: "horizontal", ratio: "1:1" }).size, "1536x1536");
  const veo = creditRoute("vid-veo")!.build({ prompt: "waves", aspect: "vertical" });
  assert.equal((veo.parameters as { aspectRatio: string; durationSeconds: number }).aspectRatio, "9:16");
  assert.equal((veo.parameters as { durationSeconds: number }).durationSeconds, 4);
  assert.equal(creditRoute("vid-kling")!.build({ prompt: "run", aspect: "horizontal", ratio: "1:1" }).aspect_ratio, "1:1");
  assert.equal((creditRoute("vid-h3max")!.build({ prompt: "run", aspect: "vertical" }).ratio), "9:16");
  const framed = creditRoute("vid-h3max")!.build({ prompt: "run", aspect: "vertical", image: "abc" });
  assert.equal("ratio" in framed, false);
  assert.equal(creditQuote("img-nano")?.credits, 13);
  assert.equal(creditQuote("son-dialogue"), null);
  assert.equal(creditQuote("son-dialogue", { prompt: "x".repeat(133) })?.credits, 3.21);
  assert.equal(standardFallbackTool("img-refs", "image", 2), "ret-modifier");
  assert.equal(standardFallbackTool("img-klein", "image", 0), "img-klein");
  assert.equal(standardFallbackTool("vid-h3-refs", "video", 1), "vid-wan");
});

test("Pika music is hidden, Nano Banana stays for a credits visitor, and the new thumbnails resolve", () => {
  const music = gesteParId("mont-musique");
  const nano = gesteParId("outil-img-nano");
  assert.ok(music && nano);
  assert.equal(gesteVisible(music, { creditsOnly: true }), false);
  assert.equal(gesteVisible(nano, { creditsOnly: true }), true);
  assert.equal(outilsPublics({ creditsOnly: true }).some(tool => tool.id === "son-musique"), false);
  assert.equal(outilsPublics({ creditsOnly: true }).some(tool => tool.id === "img-nano"), true);
  for (const id of ["dec-saison", "vid-veo", "vid-restyle"]) {
    assert.equal(vignette(id), `/exemples/vignettes/${id}.webp`);
    assert.ok(vignetteAnimee(id));
    assert.equal(existsSync(`public/exemples/vignettes/${id}.webp`), true);
  }
  assert.equal(vignette("son-voix"), "/exemples/vignettes/son-voix-ouverte.webp");
  assert.equal(vignette("son-musique"), "/exemples/vignettes/son-musique-ouverte.webp");
  assert.equal(vignette("son-bruitage"), "/exemples/vignettes/son-bruitage-ouvert.webp");
  for (const id of ["img-klein", "img-qwen", "img-seedream", "img-seedream-fond", "ret-modifier", "ret-elargir", "ret-detourer", "vid-texte"]) {
    assert.equal(existsSync(`public/exemples/vignettes/${id}.webp`), true, id);
    assert.equal(existsSync(`public/exemples/vignettes/${id}@2x.webp`), true, id);
  }
});
