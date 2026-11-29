import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pricePhrase } from "../src/lib/outils/model-label.ts";
import { BLOCKOUT_CARD, optionPrice, optionTool, tasksFor } from "../src/lib/outils/tasks.ts";
import {
  BLOCKOUT_BILLED_CREDITS_5S_720, BLOCKOUT_MODEL, blockoutBody, blockoutPrompt, blockoutRatio, blockoutReady, blockoutShown,
} from "../src/lib/router/blockout.ts";
import { creditModels, creditQuote, creditRoute } from "../src/lib/router/catalog.ts";
import { applyLook } from "../src/lib/router/look.ts";
import { filesForRoute, runRouterJob } from "../src/lib/router/run.ts";
import type { CameraKey } from "../src/lib/repere3d/pose.ts";

const JPEG = new Blob([Uint8Array.from([0xff, 0xd8, 0xff, 0xd9])], { type: "image/jpeg" });
const keys: CameraKey[] = [
  { lat: 46.49, lon: 6.74, heading: 140, tilt: -8, fov: 45, height: 12 },
  { lat: 46.491, lon: 6.741, heading: 180, tilt: -2, fov: 45, height: 6 },
  { lat: 46.492, lon: 6.742, heading: 180, tilt: -2, fov: 45, height: 6 },
];

test("vid-blockout is a 3D & sets card (BlockOut), quoted from the measured token rate", () => {
  const route = creditRoute("vid-blockout");
  assert.ok(route);
  assert.equal(route!.model, BLOCKOUT_MODEL);
  assert.equal(route!.delivery, "queue");
  assert.ok(creditModels().includes(BLOCKOUT_MODEL));
  const card = tasksFor({ creditsOnly: true }).find(task => task.id === "render-blockout");
  assert.ok(card);
  assert.equal(card!.category, "3d");
  assert.equal(card!.options[0].card, BLOCKOUT_CARD);
  assert.equal(card!.options[0].billing, "credits");
  assert.equal(card!.options[0].credits, 419);
  assert.equal(optionTool(card!.options[0]), "vid-blockout");
  assert.match(optionPrice(card!.options[0], "en") ?? "", /≈ .+ credits estimated/);
  assert.match(optionPrice(card!.options[0], "fr") ?? "", /≈ .+ crédits estimés/);
  assert.equal(tasksFor({ openWeightsOnly: true }).some(task => task.id === "render-blockout"), false);
  const five = creditQuote("vid-blockout", { seconds: 5, referenceSeconds: 5, resolution: "720p", ratio: "16:9" });
  assert.equal(five?.credits, 419);
  assert.equal(five?.high, 440);
  assert.equal(blockoutShown({ outputSeconds: 5, referenceSeconds: 5, resolution: "720p", ratio: "16:9" }), 419);
  assert.equal(blockoutShown({ outputSeconds: 5, resolution: "720p", ratio: "16:9" }), 419);
  assert.ok(Math.abs(419 - BLOCKOUT_BILLED_CREDITS_5S_720) < 1);
  assert.equal(creditQuote("vid-blockout"), null);
  assert.equal(creditQuote("vid-blockout", { seconds: 5, resolution: "720p" })?.credits, 419);
  assert.equal(creditQuote("vid-blockout", { seconds: 5, referenceSeconds: 5, resolution: "480p", ratio: "16:9" })?.credits, 187);
  assert.equal(creditQuote("vid-blockout", { seconds: 5, referenceSeconds: 5, resolution: "1080p", ratio: "16:9" })?.credits, 1031);
  assert.equal(creditQuote("vid-blockout", { seconds: 5, referenceSeconds: 10, resolution: "720p", ratio: "16:9" })?.credits, 628);
  assert.equal(creditQuote("vid-blockout", { seconds: 5, referenceSeconds: 5, resolution: "4k", ratio: "16:9" })?.credits, 1709);
  for (const figure of [five?.credits, 1031, 628, 1709]) assert.notEqual(figure, 1463);
  assert.equal(blockoutRatio(1280, 720), "16:9");
  assert.equal(blockoutRatio(720, 1280), "9:16");
  assert.equal(blockoutRatio(0, 720), null);
  assert.match(pricePhrase(five!.credits, "run", "fr"), /^≈ .+ crédits estimés$/);
  assert.match(pricePhrase(five!.credits, "run", "en"), /^≈ .+ credits estimated$/);
  const sheet = readFileSync(new URL("../src/components/app/blockout-sheet.tsx", import.meta.url), "utf8");
  assert.equal(sheet.includes("419"), false);
  assert.equal(sheet.includes("1463"), false);
  assert.equal(sheet.includes("model_provider"), false);
});

test("the prompt is the timed reference brief, and the body is reference-only", () => {
  const prompt = blockoutPrompt({ keys, seconds: 5, place: "Lavaux", looks: 2, wish: "Late sun on the vines." });
  assert.match(prompt, /^References\. @video_1 is the camera and the layout\. @image_1 is the look\. @image_2 is the look\./);
  assert.match(prompt, /Summary\. A photoreal view of Lavaux/);
  assert.match(prompt, /Late sun on the vines\./);
  assert.match(prompt, /Subject\. Lavaux, as it really looks\./);
  assert.match(prompt, /0–2\.5 s: Seen from about 12 m above the ground, facing south-east/);
  assert.match(prompt, /2\.5–5 s:/);
  assert.match(prompt, /Camera\. Follow the @video_1 trajectory exactly\./);
  assert.match(prompt, /Style\. Photoreal\./);
  assert.match(prompt, /Consistency\. Building count, placement and roof shapes stay those of @video_1 and the image references\./);
  assert.equal(prompt.includes("@image_3"), false);
  assert.equal(prompt.includes("16:9"), false);
  assert.equal(prompt.includes("720p"), false);
  assert.doesNotMatch(prompt, /\b(do not|don't|avoid|never|blockout|fps)\b/i);
  const multi = blockoutPrompt({
    keys: [],
    seconds: 7,
    shots: [
      { seconds: 5, keys: keys.slice(0, 2) },
      { seconds: 2, keys: keys.slice(1) },
    ],
  });
  assert.match(multi, /0–5 s:/);
  assert.match(multi, /5–7 s:/);
  assert.equal(multi.split("\n").filter(line => /^\d/.test(line)).length, 2);
  assert.equal(/model_provider|\bfal\b/.test(multi), false);
  const bare = blockoutPrompt({ keys: keys.slice(0, 2), seconds: 5, looks: 0 });
  assert.match(bare, /0–5 s:/);
  assert.equal(bare.includes("@image_"), false);
  assert.equal(bare.includes("@audio_1"), false);
  const scored = blockoutPrompt({ keys: [], seconds: 5, looks: 0, audio: true });
  assert.match(scored, /@audio_1 is the music/);
  assert.match(bare, /stay those of @video_1\.$/m);
  const styled = applyLook(creditRoute("vid-blockout")!, prompt, null);
  assert.equal(styled.prompt, prompt.trim());
  assert.equal(styled.route.model, BLOCKOUT_MODEL);
});

test("the body takes an https guide and up to four look images, and a mock never leaves the test", async () => {
  const route = creditRoute("vid-blockout")!;
  const looks = [1, 2, 3, 4].map(n => `https://storage.example/look-${n}.jpg`);
  const files = await filesForRoute(route, {
    prompt: "A quay.",
    aspect: "horizontal",
    ratio: "16:9",
    videoUrl: "https://storage.example/guide.mp4",
    lookUrls: looks,
    seconds: 5,
    referenceSeconds: 5,
    resolution: "720p",
  });
  const body = blockoutBody(files);
  assert.equal(body.duration, 5);
  assert.equal(body.resolution, "720p");
  assert.equal(body.ratio, "16:9");
  assert.equal(body.generate_audio, false);
  assert.equal(body.omni_reference_task_type, "reference");
  const content = body.content as { type: string; role?: string; video_url?: { url: string }; image_url?: { url: string } }[];
  assert.equal(content[0].type, "text");
  assert.equal(content[1].role, "reference_video");
  assert.equal(content[1].video_url?.url, "https://storage.example/guide.mp4");
  assert.deepEqual(content.slice(2).map(item => item.image_url?.url), looks);
  assert.equal(content.slice(2).every(item => item.role === "reference_image"), true);
  const packed = JSON.stringify(body);
  assert.equal(/model_provider|\bfal\b|fal\//.test(packed), false);
  assert.equal(packed.includes("base64"), false);
  const portrait = blockoutBody({ ...files, aspect: "vertical", ratio: "9:16", resolution: "1080p", seconds: 30.4 });
  assert.equal(portrait.ratio, "9:16");
  assert.equal(portrait.resolution, "1080p");
  assert.equal(portrait.duration, 30);
  await assert.rejects(() => filesForRoute(route, { prompt: "A quay.", video: new Blob([Uint8Array.from([1])], { type: "video/mp4" }) }), /https-video/);
  await assert.rejects(() => filesForRoute(route, { prompt: "A quay.", videoUrl: "https://storage.example/guide.mp4", images: [JPEG] }), /https-image/);
  await assert.rejects(() => filesForRoute(route, { prompt: "A quay.", videoUrl: "https://storage.example/guide.mp4", lookUrls: ["data:image/jpeg;base64,aaaa"] }), /https-image/);
  await assert.rejects(() => filesForRoute(route, { prompt: "A quay.", videoUrl: "https://storage.example/guide.mp4", lookUrls: [...looks, "https://storage.example/look-5.jpg"] }), /look-refs/);
  await assert.rejects(() => filesForRoute(route, { prompt: "A quay.", videoUrl: "https://storage.example/guide.mp4", audioUrl: "data:audio/mpeg;base64,aaaa" }), /https-audio/);
  const withAudio = blockoutBody({ ...files, audioUrl: "https://storage.example/track.mp3" });
  const heard = withAudio.content as { role?: string; audio_url?: { url: string } }[];
  assert.equal(heard.at(-1)?.role, "reference_audio");
  assert.equal(heard.at(-1)?.audio_url?.url, "https://storage.example/track.mp3");
  assert.equal(withAudio.generate_audio, false);
  assert.equal(JSON.stringify(body).includes("audio_url"), false);
  assert.equal(JSON.stringify(withAudio).includes("model_provider"), false);
  assert.deepEqual(blockoutReady({ video: true, looks: 2, seconds: 5, referenceSeconds: 5, confirmed: false }), { ok: false, reason: "confirm" });
  assert.deepEqual(blockoutReady({ video: false, looks: 0, seconds: 5, confirmed: true }), { ok: false, reason: "video" });
  assert.deepEqual(blockoutReady({ video: true, looks: 5, seconds: 5, confirmed: true }), { ok: false, reason: "looks" });
  assert.deepEqual(blockoutReady({ video: true, looks: 0, seconds: 5, confirmed: true }), { ok: false, reason: "duration" });
  assert.deepEqual(blockoutReady({ video: true, looks: 0, seconds: 5, referenceSeconds: 5, resolution: "720p", ratio: "16:9", confirmed: true }), { ok: true });

  let sent = "";
  let pathSeen = "";
  const seen: number[] = [];
  const result = await runRouterJob({
    route,
    files: { ...files, referenceSeconds: 5, resolution: "720p", ratio: "16:9" },
    wait: async () => {},
    onEstimate: credits => seen.push(credits),
    call: async (path, init) => {
      pathSeen = path;
      if (path.endsWith("/requests") && !path.includes("/requests/")) {
        sent = String(init?.body ?? "");
        return new Response(JSON.stringify({
          request_id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
          status: "IN_QUEUE",
          estimate: { min_amount_cents: 98.8416, max_amount_cents: 693.5386 },
        }), { status: 201, headers: { "content-type": "application/json", "x-uttu-estimate-credits": "1463.37" } });
      }
      if (path.endsWith("/status")) return new Response(JSON.stringify({ status: "COMPLETED" }), { status: 200, headers: { "content-type": "application/json" } });
      return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200, headers: { "content-type": "video/mp4", "x-comfy-credits-used": "418.85", "x-uttu-estimate-credits": "1463.37" } });
    },
  });
  assert.deepEqual(seen, [419]);
  assert.equal(result.credits, 418.85);
  assert.equal(result.blob.size, 4);
  assert.match(pathSeen, /\/v2\/models\/byteplus\/dreamina-seedance-2-5-260628\//);
  assert.equal(/model_provider|\bfal\b|fal\//.test(sent), false);
  assert.equal(JSON.parse(sent).omni_reference_task_type, "reference");
});

test("blockout copy exists in EN, FR, DE and ES, and French uses tu", () => {
  const read = (locale: string) => JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), "utf8")) as { blockout: Record<string, string> };
  const en = read("en").blockout;
  assert.deepEqual(Object.keys(en).sort(), ["confirm", "fileUnreadable", "fromDevice", "fromStudio", "guide", "guideMeta", "line", "looks", "model", "music", "musicDevice", "musicEmpty", "musicFormat", "musicLength", "musicSize", "musicStudio", "needLooks", "needVideo", "output", "priceWait", "size", "title"]);
  assert.equal(en.confirm, "Render the shot");
  for (const locale of ["fr", "de", "es"]) assert.deepEqual(Object.keys(read(locale).blockout).sort(), Object.keys(en).sort());
  assert.equal(en.confirm.includes("{"), false);
  assert.match(read("fr").blockout.line, /\bton\b/);
  assert.doesNotMatch(Object.values(read("fr").blockout).join(" "), /\b(vous|votre|vos)\b/i);
  assert.match(read("de").blockout.line, /deiner/);
  assert.match(read("es").blockout.line, /\btu\b/);
  for (const locale of ["en", "fr", "de", "es"]) assert.equal(read(locale).blockout.title, "BlockOut");
  const rep = (locale: string) => JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), "utf8")) as { rep3d: { keptNone: string } };
  assert.match(rep("en").rep3d.keptNone, /No view kept yet/);
  assert.doesNotMatch(rep("en").rep3d.keptNone, /ready/i);
  assert.match(rep("fr").rep3d.keptNone, /Aucune vue gardée/);
  assert.match(rep("fr").rep3d.keptNone, /\bGarde\b/);
  assert.doesNotMatch(rep("fr").rep3d.keptNone, /\b(vous|votre|vos|prête)\b/i);
  assert.match(rep("de").rep3d.keptNone, /Noch keine Ansicht/);
  assert.match(rep("es").rep3d.keptNone, /ninguna vista/);
  for (const locale of ["en", "fr", "de", "es"]) assert.equal(JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), "utf8")).toolsPage.unquoted.length > 0, true);
  const decisions = readFileSync(new URL("../docs/DECISIONS.md", import.meta.url), "utf8");
  assert.match(decisions, /2026-11-23 · Blockout 3D/);
  assert.match(decisions, /pas de Seedance/);
  assert.match(decisions, /419/);
  assert.doesNotMatch(decisions, /418,76/);
});
