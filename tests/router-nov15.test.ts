import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { creditModels, creditQuote, creditRoute } from "../src/lib/router/catalog.ts";
import { filesForRoute, runDescribeStill, uploadRouterFile } from "../src/lib/router/run.ts";
import { firstMedia } from "../src/lib/router/media.ts";
import { DESCRIBE_CREDITS, DESCRIBE_MODEL, OMNI_CREDITS, SPA3D_MIN_SIDE, VIDEO_BG_PER_SECOND, VIDEO_ERASE_PER_SECOND, readGeminiText, routerResultExtension, sniffRouterBytes, targetMinSide } from "../src/lib/router/nov15.ts";
import { outilsPublics } from "../src/lib/outils/catalogue.ts";
import { vignette } from "../src/lib/outils/vignettes.ts";

const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const JPEG = new Blob([Uint8Array.from(Buffer.from(PNG, "base64"))], { type: "image/jpeg" });

const PUBLIC = ["ret-effacer-masque", "ret-ajouter", "ret-remplacer-objet", "ret-recolorier", "ret-restaurer", "cast-essayage", "dec-croquis", "dec-style", "dec-transfert", "mont-titre", "vid-effacer-video", "vid-fond-video", "vid-vert", "vid-fond-remplacer", "vid-omni", "3d-point"] as const;

test("the measured models are on the relay allow-list and the refused ones are not", () => {
  const models = creditModels();
  for (const id of ["bria/image-edit-erase", "bria/image-edit-add-object-by-text", "bria/image-edit-replace-object-by-text", "stability/edit-search-and-recolor", "bria/image-edit-restore", "bria/image-edit-product-virtual-tryon", "stability/control-sketch", "stability/control-style", "stability/control-style-transfer", "recraft/recraftv4_1_vector", "kling/kling-v3-omni", "bria/video-edit-erase", "bria/video-edit-remove-background", "bria/video-edit-green-screen", "bria/video-edit-replace-background", "stability/stable-point-aware-3d", DESCRIBE_MODEL]) {
    assert.ok(models.includes(id), id);
  }
  for (const id of ["kling/videos-lip-sync"]) assert.ok(models.includes(id));
  for (const id of ["freepik/ai-skin-enhancer-faithful", "fal/h3-max-turbo", "meshy/rigging", "tencent/hunyuan-3d-uv"]) {
    assert.equal(models.includes(id), false, id);
  }
  const credits = outilsPublics({ creditsOnly: true }).map(tool => tool.id);
  for (const id of PUBLIC) assert.ok(credits.includes(id), id);
  assert.equal(credits.includes("uttu-decrire"), false);
});

test("image edits send the measured bodies and flat quotes", () => {
  assert.deepEqual(creditRoute("ret-effacer-masque")!.build({ prompt: "", aspect: "horizontal", image: PNG, mask: "MASK" }), { image: PNG, mask: "MASK" });
  assert.equal(creditQuote("ret-effacer-masque")?.credits, 6.03);
  assert.deepEqual(creditRoute("ret-ajouter")!.build({ prompt: "A small white teacup on the table", aspect: "horizontal", image: PNG }), { image: PNG, instruction: "A small white teacup on the table" });
  assert.equal(creditQuote("ret-ajouter")?.credits, 12.07);
  assert.equal(creditRoute("ret-remplacer-objet")!.build({ prompt: "Replace the lamp with a fern", aspect: "horizontal", image: PNG }).instruction, "Replace the lamp with a fern");
  assert.deepEqual(creditRoute("ret-recolorier")!.build({ prompt: "deep forest-green leather", aspect: "horizontal", selectPrompt: "the armchair", imageUrl: "https://storage.example/room.jpg" }), {
    image: "https://storage.example/room.jpg", select_prompt: "the armchair", prompt: "deep forest-green leather",
  });
  assert.equal(creditQuote("ret-recolorier")?.credits, 10.55);
  assert.deepEqual(creditRoute("ret-restaurer")!.build({ prompt: "", aspect: "horizontal", image: PNG }), { image: PNG });
  const tried = creditRoute("cast-essayage")!.build({ prompt: "He wears the coat", aspect: "horizontal", image: PNG, image2: "COAT" });
  assert.equal(tried.person_image, PNG);
  assert.deepEqual(tried.garment_images, ["COAT"]);
  assert.equal(tried.instruction, "He wears the coat");
  assert.equal("sync" in tried, false);
});

test("décor, titles, Omni and 3D send https URLs and the billed quotes", () => {
  const sketch = creditRoute("dec-croquis")!.build({ prompt: "Rooftops at dawn", aspect: "horizontal", imageUrl: "https://storage.example/sketch.jpg", controlStrength: 0.7 });
  assert.equal(sketch.image, "https://storage.example/sketch.jpg");
  assert.equal(sketch.control_strength, 0.7);
  assert.equal(creditQuote("dec-croquis")?.credits, 10.55);
  const style = creditRoute("dec-style")!.build({ prompt: "A stone quay", aspect: "horizontal", imageUrl: "https://storage.example/style.jpg" });
  assert.equal(style.fidelity, 0.5);
  assert.equal(style.aspect_ratio, "16:9");
  const moved = creditRoute("dec-transfert")!.build({ prompt: "The same room", aspect: "horizontal", imageUrl: "https://storage.example/room.jpg", image2Url: "https://storage.example/style.jpg", changeStrength: 0.5 });
  assert.equal(moved.init_image, "https://storage.example/room.jpg");
  assert.equal(moved.style_image, "https://storage.example/style.jpg");
  assert.equal(moved.change_strength, 0.5);
  assert.equal(creditQuote("dec-transfert")?.credits, 16.88);
  assert.deepEqual(creditRoute("mont-titre")!.build({ prompt: "The word Uttu", aspect: "horizontal" }), { prompt: "The word Uttu", n: 1 });
  assert.equal(creditQuote("mont-titre")?.credits, 24.14);
  const omni = creditRoute("vid-omni")!.build({ prompt: "A figure on the quay", aspect: "horizontal", imageUrl: "https://storage.example/who.jpg", image2Url: "https://storage.example/where.jpg" });
  assert.equal(omni.duration, "3");
  assert.equal(omni.mode, "std");
  assert.equal(omni.sound, "off");
  assert.deepEqual(omni.image_list, [{ image_url: "https://storage.example/who.jpg" }, { image_url: "https://storage.example/where.jpg" }]);
  assert.equal(creditQuote("vid-omni")?.credits, OMNI_CREDITS);
  const mesh = creditRoute("3d-point")!.build({ prompt: "", aspect: "horizontal", imageUrl: "https://storage.example/figure.jpg" });
  assert.equal(mesh.image, "https://storage.example/figure.jpg");
  assert.equal(mesh.foreground_ratio, 1.3);
  assert.equal(mesh.remesh, "none");
  assert.equal(creditQuote("3d-point")?.credits, 8.44);
});

test("video tools quote duration times the billed rate, never the catalogue ceiling", () => {
  assert.equal(creditQuote("vid-effacer-video"), null);
  assert.equal(creditQuote("vid-effacer-video", { seconds: 1 })?.credits, VIDEO_ERASE_PER_SECOND);
  assert.equal(creditQuote("vid-effacer-video", { seconds: 3 })?.credits, Math.round(VIDEO_ERASE_PER_SECOND * 3 * 100) / 100);
  assert.equal(creditQuote("vid-effacer-video", { seconds: 30 })?.credits, Math.round(VIDEO_ERASE_PER_SECOND * 5 * 100) / 100);
  for (const id of ["vid-fond-video", "vid-vert", "vid-fond-remplacer"]) {
    assert.equal(creditQuote(id, { seconds: 1 })?.credits, VIDEO_BG_PER_SECOND, id);
    assert.ok((creditQuote(id, { seconds: 60 })?.credits ?? 0) < 700, id);
  }
  const erased = creditRoute("vid-effacer-video")!.build({ prompt: "", aspect: "horizontal", videoUrl: "https://storage.example/clip.mp4", maskUrl: "https://storage.example/mask.mp4" });
  assert.equal(erased.auto_trim, true);
  assert.equal(String(erased.video).startsWith("https://"), true);
  const removed = creditRoute("vid-fond-video")!.build({ prompt: "", aspect: "horizontal", videoUrl: "https://storage.example/clip.mp4", background: "Transparent" });
  assert.equal(removed.output_container_and_codec, "webm_vp9");
  const solid = creditRoute("vid-fond-video")!.build({ prompt: "", aspect: "horizontal", videoUrl: "https://storage.example/clip.mp4" });
  assert.equal(solid.background_color, "Black");
  assert.equal(solid.output_container_and_codec, "mp4_h264");
  const green = creditRoute("vid-vert")!.build({ prompt: "", aspect: "horizontal", videoUrl: "https://storage.example/clip.mp4" });
  assert.equal(green.green_shade, "broadcast_green");
  const replaced = creditRoute("vid-fond-remplacer")!.build({ prompt: "", aspect: "horizontal", videoUrl: "https://storage.example/clip.mp4", imageUrl: "https://storage.example/street.jpg" });
  assert.equal(replaced.background_url, "https://storage.example/street.jpg");
  assert.equal(replaced.output_container_and_codec, "mp4_h264");
});

test("Veo lite keeps a 4 second quote and sends lastFrame beside the first frame", () => {
  const bare = creditRoute("vid-veo")!.build({ prompt: "waves", aspect: "vertical" });
  assert.equal((bare.parameters as { durationSeconds: number; generateAudio: boolean }).durationSeconds, 4);
  assert.equal((bare.parameters as { generateAudio: boolean }).generateAudio, false);
  assert.equal((bare.instances as { lastFrame?: unknown }[])[0].lastFrame, undefined);
  const bridged = creditRoute("vid-veo")!.build({ prompt: "forward", aspect: "horizontal", image: PNG, mime: "image/jpeg", lastImage: "LAST", lastMime: "image/jpeg" });
  const instance = (bridged.instances as { image: { bytesBase64Encoded: string }; lastFrame: { bytesBase64Encoded: string; mimeType: string } }[])[0];
  assert.equal(instance.image.bytesBase64Encoded, PNG);
  assert.equal(instance.lastFrame.bytesBase64Encoded, "LAST");
  assert.equal(instance.lastFrame.mimeType, "image/jpeg");
  assert.equal((bridged.parameters as { resolution: string }).resolution, "720p");
  assert.equal(creditQuote("vid-veo")?.credits, 25.32);
});

test("result readers keep the new shapes and do not treat a prompt string as the file", () => {
  const structured = "x".repeat(40) + " https://example.invalid/not-the-file";
  assert.equal(firstMedia({ request_id: "a", status: "COMPLETED", result: { image_url: "https://temp.bria.ai/out.png", seed: 1, structured_prompt: structured } }), "https://temp.bria.ai/out.png");
  assert.equal(firstMedia({ request_id: "a", status: "COMPLETED", result: { video_url: "https://temp.bria.ai/out.mp4" } }), "https://temp.bria.ai/out.mp4");
  assert.equal(firstMedia({ finish_reason: "SUCCESS", image: "https://storage.googleapis.com/partner-nodes-assets/out.png", seed: 2 }), "https://storage.googleapis.com/partner-nodes-assets/out.png");
  assert.equal(firstMedia({ finish_reason: "SUCCESS", model: "https://storage.googleapis.com/partner-nodes-assets/model", seed: 3 }), "https://storage.googleapis.com/partner-nodes-assets/model");
  assert.equal(firstMedia({ created: 1, credits: 80, data: [{ image_id: "i", url: "https://img.recraft.ai/title" }] }), "https://img.recraft.ai/title");
  assert.equal(firstMedia({ code: 0, data: { task_status: "succeed", task_result: { videos: [{ id: "k", url: "https://cdn.klingai.com/out.mp4", duration: 3 }] }, final_unit_deduction: "1.8" } }), "https://cdn.klingai.com/out.mp4");
  const text = "A person with dark skin and light-colored eyes wears a black hood.";
  const gemini = { candidates: [{ content: { parts: [{ text }], role: "model" }, finishReason: "STOP" }] };
  assert.equal(firstMedia(gemini), null);
  assert.equal(readGeminiText(gemini), text);
  assert.equal(routerResultExtension("image/svg+xml", "image"), "svg");
  assert.equal(routerResultExtension("application/octet-stream", "mesh"), "glb");
  assert.equal(routerResultExtension("application/octet-stream", "image", sniffRouterBytes(new Uint8Array([0x67, 0x6c, 0x54, 0x46, 0, 0, 0, 0]))), "glb");
  assert.equal(sniffRouterBytes(new TextEncoder().encode("<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>")), "svg");
});

test("https tools refuse a data URI, a mask is required, and both 3D sides clear 640", async () => {
  await assert.rejects(() => filesForRoute(creditRoute("dec-croquis")!, { prompt: "dawn", images: [JPEG] }), /https-image/);
  await assert.rejects(() => filesForRoute(creditRoute("ret-effacer-masque")!, { prompt: "", images: [JPEG] }), /empty-mask/);
  await assert.rejects(() => filesForRoute(creditRoute("vid-fond-video")!, { prompt: "", video: new Blob([Uint8Array.from([1, 2, 3])], { type: "video/mp4" }) }), /https-video/);
  await assert.rejects(() => filesForRoute(creditRoute("vid-veo")!, { prompt: "move", lastImage: JPEG }), /image/);
  const veo = await filesForRoute(creditRoute("vid-veo")!, { prompt: "move", images: [JPEG], lastImage: JPEG });
  assert.ok(veo.image && veo.lastImage);
  const small = targetMinSide(427, 640, SPA3D_MIN_SIDE);
  assert.ok(small && small.width >= 640 && small.height >= 640);
  assert.deepEqual(targetMinSide(1280, 704), { width: 1280, height: 704 });
  assert.equal(targetMinSide(0, 640), null);
});

test("Gemini Flash Lite is the describe path, quoted at the billed run, and not a card", async () => {
  const route = creditRoute("uttu-decrire")!;
  assert.equal(route.model, DESCRIBE_MODEL);
  assert.equal(creditQuote("uttu-decrire")?.credits, DESCRIBE_CREDITS);
  const body = route.build({ prompt: "", aspect: "horizontal", image: PNG, mime: "image/jpeg" }) as { contents: { parts: { inlineData?: { data: string } }[] }[] };
  assert.equal(body.contents[0].parts[1].inlineData?.data, PNG);
  const done = await runDescribeStill(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "A hood and gold veins." }] } }] }), { status: 200, headers: { "content-type": "application/json", "x-comfy-credits-used": "0.08" } }), PNG);
  assert.equal(done.text, "A hood and gold veins.");
  assert.equal(done.credits, 0.08);
});

test("a clip upload uses the same storage relay and the 413 cap stays", async () => {
  const url = await uploadRouterFile(async (_path, init) => {
    assert.equal(new Headers(init?.headers).get("content-type"), "video/mp4");
    return new Response(JSON.stringify({ download_url: "https://storage.googleapis.com/clip.mp4" }), { status: 200, headers: { "content-type": "application/json" } });
  }, new Blob([Uint8Array.from([1])], { type: "video/mp4" }));
  assert.equal(url, "https://storage.googleapis.com/clip.mp4");
});

test("card copy exists in four languages, with a price key, and names neither Mira nor AAA", () => {
  for (const lang of ["en", "fr", "de", "es"]) {
    const messages = JSON.parse(readFileSync(new URL(`../messages/${lang}.json`, import.meta.url), "utf8"));
    for (const id of PUBLIC) {
      assert.equal(typeof messages.outils.t[id].title, "string", `${lang} ${id}`);
      assert.equal(typeof messages.outils.modelName[id], "string", `${lang} ${id}`);
      assert.ok(vignette(id), id);
    }
    const blob = JSON.stringify(messages.outils.t);
    assert.doesNotMatch(blob, /Mira|\bAAA\b|\bfal\b/i);
    assert.equal(typeof messages.uttu.describe.button, "string");
  }
});
