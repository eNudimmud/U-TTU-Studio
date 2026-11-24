import test from "node:test";
import assert from "node:assert/strict";
import { creditModels, creditQuote, creditRoute } from "../src/lib/router/catalog.ts";
import { ROUTER_UPLOAD_PATH, relayRouter, relayStorageUpload } from "../src/lib/router/relay.ts";
import { filesForRoute, ROUTER_AUDIO_MAX, runContinueShot, runRouterJob, uploadRouterImage } from "../src/lib/router/run.ts";
import { continuationEdit } from "../src/lib/router/continue.ts";
import { firstMedia } from "../src/lib/router/media.ts";
import { LIGHT_DIRECTIONS, LIGHT_TYPES, extendBody, extendQuote, avatarQuote, lumaGenerationId, seedClipBody } from "../src/lib/router/new-tools.ts";
import { replaceClipMedia } from "../src/lib/montage/edit.ts";
import { parseSequenceFiche, sequenceFiche } from "../src/lib/montage/fiche.ts";
import { outilsPublics } from "../src/lib/outils/catalogue.ts";
import { readFileSync } from "node:fs";

const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

test("an imported clip keeps its original frames and only adds the extension after the seed", () => {
  const edit = continuationEdit(7, 5, 10);
  assert.equal(edit.video[0].source, "source");
  assert.equal(edit.video[0].end, 7);
  assert.equal(edit.video[1].start, 5);
  assert.equal(edit.video.reduce((total, clip) => total + clip.end - clip.start, 0), 12);
  assert.throws(() => continuationEdit(7, 5, 5), /original/);
  assert.throws(() => continuationEdit(NaN, 5, 10), /original/);
});

test("Luma extension does not encode or upload the original video", async () => {
  const route = creditRoute("vid-continuer")!;
  const files = await filesForRoute(route, { prompt: "fog", generationId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee", video: new Blob([new Uint8Array(4_000_000)], { type: "video/mp4" }) });
  assert.equal(files.video, undefined);
  assert.equal(files.videoUrl, undefined);
  assert.equal(files.generationId, "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee");
});

test("an unknown audio duration and an empty synchronous result are refused", async () => {
  await assert.rejects(() => filesForRoute(creditRoute("vid-avatar")!, { prompt: "hi" }), /audio-duration/);
  await assert.rejects(() => runRouterJob({ route: { ...creditRoute("ret-relight")!, delivery: "sync" }, files: { prompt: "", aspect: "horizontal", image: PNG }, call: async () => new Response(null, { status: 200 }) }), /aucun fichier/);
});

test("a local assembled clip cannot retain a stale provider id or reset its trim-in", () => {
  const edit = { id: "cut", name: "Cut", audio: [], video: [{ id: "clip", source: "old.mp4", kind: "video" as const, label: "clip", media: 7, start: 1, end: 7, takeId: null, lumaId: "old-id" }] };
  const next = replaceClipMedia(edit, "clip", { source: "joined.mp4", media: 12 });
  assert.equal(next.video[0].lumaId, undefined);
  assert.equal(next.video[0].start, 1);
  assert.equal(next.video[0].end, 12);
  assert.equal(edit.video[0].source, "old.mp4");
});

test("the seven models are on the relay allow-list, and remove-background stays the old card", () => {
  const models = creditModels();
  for (const id of ["bria/image-edit-relight", "bria/image-edit-erase-by-text", "bria/image-edit-replace-background", "bria/image-edit-gen-fill", "stability/control-structure", "luma_2/ray-3.2", "kling/videos-avatar-image2video"]) {
    assert.ok(models.includes(id), id);
  }
  assert.equal(creditRoute("ret-detourer")?.model, "bria/image-edit-remove-background");
  const credits = outilsPublics({ creditsOnly: true }).map(tool => tool.id);
  for (const id of ["ret-relight", "ret-effacer-texte", "dec-fond", "ret-remplir", "dec-structure", "vid-continuer", "vid-avatar"]) assert.ok(credits.includes(id), id);
  assert.equal(credits.filter(id => id === "ret-detourer").length, 1);
  assert.equal(credits.includes("ret-eclairer-ouvert"), false);
});

test("relight, erase, replace and fill send the measured bodies and flat quotes", () => {
  const relight = creditRoute("ret-relight")!;
  assert.deepEqual(relight.build({ prompt: "", aspect: "horizontal", image: PNG, lightType: "sunrise light", lightDirection: "side" }), {
    image: PNG, light_type: "sunrise light", light_direction: "side",
  });
  assert.equal(relight.build({ prompt: "", aspect: "horizontal", image: PNG }).light_type, "sunrise light");
  assert.ok(LIGHT_TYPES.includes("sunrise light"));
  assert.ok(LIGHT_DIRECTIONS.includes("side"));
  assert.equal(creditQuote("ret-relight")?.credits, 12.07);
  const erase = creditRoute("ret-effacer-texte")!;
  assert.deepEqual(erase.build({ prompt: "the floor lamp", aspect: "horizontal", image: PNG }), { image: PNG, object_name: "the floor lamp" });
  assert.equal(creditQuote("ret-effacer-texte")?.credits, 12.07);
  const replace = creditRoute("dec-fond")!;
  const painted = replace.build({ prompt: "a rainy street", aspect: "horizontal", image: PNG });
  assert.equal(painted.prompt, "a rainy street");
  assert.equal(painted.refine_prompt, false);
  assert.equal("ref_images" in painted, false);
  const referred = replace.build({ prompt: "ignored", aspect: "horizontal", image: PNG, refImage: "REF" }) as { ref_images?: string[]; prompt?: string };
  assert.deepEqual(referred.ref_images, ["REF"]);
  assert.equal("prompt" in referred, false);
  const fill = creditRoute("ret-remplir")!;
  assert.deepEqual(fill.build({ prompt: "a fern", aspect: "horizontal", image: PNG, mask: "MASK" }), { image: PNG, mask: "MASK", prompt: "a fern" });
  assert.equal(creditQuote("ret-remplir")?.credits, 9.05);
});

test("keep-the-layout quotes 10.55 and only sends an https image at strength 0.85", () => {
  const route = creditRoute("dec-structure")!;
  assert.equal(route.model, "stability/control-structure");
  assert.equal(creditQuote("dec-structure")?.credits, 10.55);
  const body = route.build({ prompt: "snow at dusk", aspect: "horizontal", imageUrl: "https://storage.example/place.jpg", image: PNG });
  assert.equal(body.image, "https://storage.example/place.jpg");
  assert.equal(body.control_strength, 0.85);
  assert.equal(body.output_format, "png");
  assert.equal(String(body.image).startsWith("data:"), false);
});

test("continue-the-shot never sends duration or aspect ratio, and a non-Luma clip pays for a seed", () => {
  const route = creditRoute("vid-continuer")!;
  const body = extendBody({ prompt: "The fog thickens", aspect: "horizontal", generationId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee" });
  assert.deepEqual(body, {
    prompt: "The fog thickens",
    type: "video",
    video: { resolution: "540p", start_frame: { generation_id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee" } },
  });
  assert.equal("duration" in (body.video as object), false);
  assert.equal("aspect_ratio" in body, false);
  assert.equal((body.video as { resolution: string }).resolution, "540p");
  const seed = seedClipBody({ prompt: "The fog thickens", aspect: "horizontal", image: PNG, mime: "image/jpeg" });
  assert.equal((seed.video as { resolution: string }).resolution, "360p");
  assert.equal((seed.video as { duration: string }).duration, "5s");
  assert.equal(creditQuote("vid-continuer")?.credits, extendQuote(false).credits);
  assert.equal(creditQuote("vid-continuer", { luma: true })?.credits, 31.65);
  assert.equal(creditQuote("vid-recadrer", { seconds: 5 })?.credits, Math.round(25.32 * 5 * 100) / 100);
  assert.equal(route.model, "luma_2/ray-3.2");
});

test("talking portrait quotes max(23.63, 9.85 × seconds) and caps the audio at 30 s", () => {
  const route = creditRoute("vid-avatar")!;
  assert.equal(route.model, "kling/videos-avatar-image2video");
  assert.deepEqual(route.build({ prompt: "He speaks quietly", aspect: "horizontal", image: PNG, sound: "WAV" }), {
    image: PNG, sound_file: "WAV", mode: "std", prompt: "He speaks quietly",
  });
  assert.equal(avatarQuote().credits, 23.63);
  assert.equal(avatarQuote(2.4).credits, Math.round(Math.max(23.63, 9.85 * 2.4) * 100) / 100);
  assert.equal(avatarQuote(30).credits, Math.round(9.85 * 30 * 100) / 100);
  assert.equal(avatarQuote(90).credits, avatarQuote(30).credits);
});

test("result parsers keep Bria, Stability, Kling and the Luma generation id", () => {
  const structured = JSON.stringify({ note: "https://example.invalid/not-the-file" });
  assert.equal(firstMedia({
    request_id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
    status: "COMPLETED",
    result: { image_url: "https://temp.bria.ai/out.png", seed: 1, structured_prompt: structured },
  }), "https://temp.bria.ai/out.png");
  assert.equal(firstMedia({ finish_reason: "SUCCESS", image: "https://storage.googleapis.com/partner-nodes-assets/out.png", seed: 2 }), "https://storage.googleapis.com/partner-nodes-assets/out.png");
  assert.equal(firstMedia({ code: 0, data: { task_status: "succeed", task_result: { videos: [{ id: "k", url: "https://klingai.com/out.mp4", duration: 2.4 }] } } }), "https://klingai.com/out.mp4");
  const luma = { id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee", state: "completed", output: [{ type: "video", url: "https://cdn.example/out.mp4" }] };
  assert.equal(firstMedia(luma), "https://cdn.example/out.mp4");
  assert.equal(lumaGenerationId(luma), luma.id);
  assert.equal(lumaGenerationId({ request_id: luma.id, status: "COMPLETED" }), null);
});

test("an empty mask is refused before a request, and structure refuses a data URI", async () => {
  const fill = creditRoute("ret-remplir")!;
  await assert.rejects(() => filesForRoute(fill, { prompt: "a fern", images: [new Blob([PNG], { type: "image/png" })] }), /empty-mask/);
  const structure = creditRoute("dec-structure")!;
  await assert.rejects(() => filesForRoute(structure, { prompt: "snow", images: [new Blob([PNG], { type: "image/png" })] }), /https-image/);
  const avatar = creditRoute("vid-avatar")!;
  const audio = new Blob([new Uint8Array(32)], { type: "audio/wav" });
  const image = new Blob([new Uint8Array(32)], { type: "image/jpeg" });
  await assert.rejects(() => filesForRoute(avatar, { prompt: "quiet", images: [image], audio, seconds: 40 }), /long-audio/);
  await assert.rejects(() => filesForRoute(avatar, { prompt: "quiet", images: [image], audio, seconds: 1 }), /short-audio/);
});

test("the storage upload is server-side and returns the download URL", async () => {
  const seen: string[] = [];
  const request = new Request("https://uttu-studio.app/api/router/upload", {
    method: "POST",
    headers: { origin: "https://uttu-studio.app", "content-type": "image/jpeg", "x-api-key": "comfyui-secret-key", "x-uttu-file-name": "place.jpg" },
    body: new Uint8Array([1, 2, 3, 4]),
  });
  const response = await relayStorageUpload(request, async (input, init) => {
    seen.push(String(input));
    if (String(input).endsWith("/customers/storage")) {
      assert.equal(new Headers(init?.headers).get("x-api-key"), "comfyui-secret-key");
      const body = JSON.parse(String(init?.body)) as { file_name: string; content_type: string; file_hash: string };
      assert.equal(body.file_name, "place.jpg");
      assert.equal(body.content_type, "image/jpeg");
      assert.match(body.file_hash, /^[0-9a-f]{64}$/);
      return new Response(JSON.stringify({ upload_url: "https://storage.googleapis.com/upload", download_url: "https://storage.googleapis.com/download.jpg" }), { status: 200, headers: { "content-type": "application/json" } });
    }
    assert.equal(init?.method, "PUT");
    assert.equal(new Headers(init?.headers).get("content-type"), "image/jpeg");
    return new Response(null, { status: 200 });
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { download_url: "https://storage.googleapis.com/download.jpg" });
  assert.equal(seen[0], "https://api.comfy.org/customers/storage");
  assert.equal(ROUTER_UPLOAD_PATH, "/api/router/upload");
});

test("the real upload route accepts a wav and an mp3 and refuses a file past the audio cap", async () => {
  async function upload(type: string, name: string, bytes: Uint8Array<ArrayBuffer>) {
    const request = new Request("https://uttu-studio.app/api/router/upload", {
      method: "POST",
      headers: { origin: "https://uttu-studio.app", "content-type": type, "x-api-key": "comfyui-secret-key", "x-uttu-file-name": name },
      body: new Blob([bytes]),
    });
    return relayRouter(request, async (input, init) => {
      if (String(input).endsWith("/customers/storage")) {
        const body = JSON.parse(String(init?.body)) as { content_type: string; file_name: string };
        assert.equal(body.content_type, type);
        assert.equal(body.file_name, name);
        return new Response(JSON.stringify({ upload_url: "https://storage.googleapis.com/upload", download_url: "https://storage.googleapis.com/track" }), { status: 200, headers: { "content-type": "application/json" } });
      }
      assert.equal(init?.method, "PUT");
      assert.equal(new Headers(init?.headers).get("content-type"), type);
      return new Response(null, { status: 200 });
    });
  }
  const mp3 = await upload("audio/mpeg", "track.mp3", Uint8Array.from([1, 2, 3, 4]));
  assert.equal(mp3.status, 200);
  assert.equal((await mp3.json() as { download_url: string }).download_url, "https://storage.googleapis.com/track");
  const wav = await upload("audio/wav", "track.wav", Uint8Array.from([82, 73, 70, 70]));
  assert.equal(wav.status, 200);
  const pastInline = await upload("audio/mpeg", "longer.mp3", new Uint8Array(3_200_001));
  assert.equal(pastInline.status, 200);
  const ogg = await upload("audio/ogg", "room.ogg", Uint8Array.from([1]));
  assert.equal(ogg.status, 415);
  assert.equal(await ogg.text(), "Fichier refusé.");
  const heavy = await upload("audio/wav", "long.wav", new Uint8Array(ROUTER_AUDIO_MAX + 1));
  assert.equal(heavy.status, 413);
});

test("continue replaces the montage clip and keeps the new Luma id", async () => {
  const route = creditRoute("vid-continuer")!;
  const files = { prompt: "fog", aspect: "horizontal" as const, image: PNG, mime: "image/jpeg" };
  const steps: string[] = [];
  const done = await runContinueShot({
    route,
    files,
    wait: async () => {},
    call: async (path, init) => {
      steps.push(`${path} ${init?.method ?? "GET"}`);
      if (path.endsWith("/requests") && init?.method === "POST") {
        const body = JSON.parse(String(init.body)) as { video: { resolution?: string; duration?: string; start_frame: { generation_id?: string; data?: string } } };
        if (!body.video.start_frame.generation_id) assert.equal(body.video.resolution, "360p");
        else {
          assert.equal(body.video.resolution, "540p");
          assert.equal(body.video.duration, undefined);
        }
        return new Response(JSON.stringify({ request_id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc" }), { status: 201, headers: { "content-type": "application/json" } });
      }
      if (path.endsWith("/status")) return new Response(JSON.stringify({ status: "COMPLETED" }), { status: 200, headers: { "content-type": "application/json" } });
      const generation = steps.filter(item => item.includes("POST")).length > 1 ? "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" : "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
      return new Response(new Uint8Array([9, 9]), { status: 200, headers: { "content-type": "video/mp4", "x-uttu-generation-id": generation, "x-comfy-credits-used": generation.startsWith("aaaa") ? "12.66" : "31.65" } });
    },
  });
  assert.equal(done.blob.size, 2);
  assert.equal(done.credits, 44.31);
  assert.equal(done.generationId, "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
  const edit = { id: "suite", name: "Séquence", video: [{ id: "clip", kind: "video" as const, source: "old.mp4", label: "old", media: 5, start: 0, end: 5, takeId: null }], audio: [] };
  const next = replaceClipMedia(edit, "clip", { source: "Projets/atelier/Assets/new.mp4", media: 9.4, lumaId: done.generationId ?? undefined });
  assert.equal(next.video[0].source, "Projets/atelier/Assets/new.mp4");
  assert.equal(next.video[0].media, 9.4);
  assert.equal(next.video[0].lumaId, done.generationId);
  assert.equal(next.video.length, 1);
  const round = parseSequenceFiche("suite", sequenceFiche(next));
  assert.equal(round?.video[0].lumaId, done.generationId);
});

test("card copy exists in four languages and the model line carries a price key", () => {
  for (const lang of ["en", "fr", "de", "es"]) {
    const messages = JSON.parse(readFileSync(new URL(`../messages/${lang}.json`, import.meta.url), "utf8"));
    for (const id of ["ret-relight", "ret-effacer-texte", "dec-fond", "ret-remplir", "dec-structure", "vid-continuer", "vid-avatar"]) {
      assert.equal(typeof messages.outils.t[id].title, "string", `${lang} ${id}`);
      assert.equal(typeof messages.outils.modelName[id], "string", `${lang} ${id}`);
    }
    assert.equal(messages.outils.t["ret-detourer"].title.length > 0, true);
    assert.doesNotMatch(JSON.stringify(messages.outils.t["vid-avatar"]), /Mira|\bAAA\b/);
  }
  const hub = readFileSync(new URL("../src/components/app/outils-hub.tsx", import.meta.url), "utf8");
  assert.match(hub, /modelPriceLabel\(/);
  assert.match(hub, /data-model-current/);
});

test("uploadRouterImage returns the download URL and does not call the model", async () => {
  const url = await uploadRouterImage(async (path) => {
    assert.equal(path, "/upload");
    return new Response(JSON.stringify({ download_url: "https://storage.googleapis.com/file.jpg" }), { status: 200, headers: { "content-type": "application/json" } });
  }, new Blob([new Uint8Array([1])], { type: "image/jpeg" }));
  assert.equal(url, "https://storage.googleapis.com/file.jpg");
});
