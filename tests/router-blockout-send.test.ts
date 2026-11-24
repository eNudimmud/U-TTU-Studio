import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { blockoutFailure, blockoutSendStep, loadBlockoutSend, sendBlockout } from "../src/lib/router/blockout-send.ts";
import { BLOCKOUT_MODEL, blockoutScrollBehavior } from "../src/lib/router/blockout.ts";
import { CONTENT_POLICY_MESSAGE } from "../src/lib/router/errors.ts";
import { ROUTER_AUDIO_MAX } from "../src/lib/router/run.ts";
import { RenderError } from "../src/lib/render/client.ts";
import { INSUFFICIENT_CREDITS_MESSAGE, SUBSCRIPTION_REQUIRED_MESSAGE } from "../src/lib/render/subscription-required.ts";

const GUIDE = "https://storage.example/guide.mp4";
const LOOKS = ["https://storage.example/look-a.jpg", "https://storage.example/look-b.jpg"];
const JOB = {
  confirmed: true,
  prompt: "A photoreal view of this place.",
  seconds: 5,
  referenceSeconds: 5,
  resolution: "720p",
  ratio: "16:9",
  guideUrl: GUIDE,
  looks: LOOKS.map(url => ({ url })),
};

function queue(options: { status?: number; errorType?: string; hang?: boolean; billed?: string } = {}) {
  const calls: { path: string; body: string }[] = [];
  const seen: number[] = [];
  const call = async (path: string, init?: RequestInit) => {
    calls.push({ path, body: String(init?.body ?? "") });
    if (options.hang) return new Promise<Response>(() => {});
    if (path.endsWith("/requests") && !path.includes("/requests/")) {
      if (options.status && options.status !== 201) {
        return new Response("{}", { status: options.status, headers: options.errorType ? { "x-comfy-error-type": options.errorType } : {} });
      }
      return new Response(JSON.stringify({
        request_id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
        status: "IN_QUEUE",
        estimate: { min_amount_cents: 98.8416, max_amount_cents: 693.5386 },
      }), { status: 201, headers: { "content-type": "application/json", "x-uttu-estimate-credits": "1463.37" } });
    }
    if (path.endsWith("/status")) return new Response(JSON.stringify({ status: "COMPLETED" }), { status: 200 });
    return new Response(new Uint8Array([1, 2, 3, 4]), {
      status: 200,
      headers: { "content-type": "video/mp4", "x-comfy-credits-used": options.billed ?? "418.85", "x-uttu-estimate-credits": "1463.37" },
    });
  };
  return { call, calls, seen };
}

test("nothing is sent before the visitor confirms", async () => {
  const { call, calls } = queue();
  const held = await sendBlockout({ ...JOB, confirmed: false, call, onEstimate: credits => { throw new Error(String(credits)); } });
  assert.deepEqual(held, { sent: false });
  assert.equal(calls.length, 0);
});

test("a confirmed click sends one job with the guide, the length, the size and the looks", async () => {
  const { call, calls, seen } = queue();
  const done = await sendBlockout({
    ...JOB,
    call,
    wait: async () => {},
    onEstimate: credits => seen.push(credits),
  });
  assert.equal(done.sent, true);
  if (!done.sent) return;
  const posts = calls.filter(item => item.path === `/v2/models/${BLOCKOUT_MODEL}/requests`);
  assert.equal(posts.length, 1);
  assert.equal(calls.filter(item => item.path.includes("/upload")).length, 0);
  const body = JSON.parse(posts[0].body) as {
    duration?: number;
    resolution?: string;
    model?: unknown;
    model_provider?: unknown;
    content: { type: string; role?: string; video_url?: { url: string }; image_url?: { url: string } }[];
  };
  assert.equal(body.duration, 5);
  assert.equal(body.resolution, "720p");
  assert.equal(body.content[1].role, "reference_video");
  assert.equal(body.content[1].video_url?.url, GUIDE);
  assert.deepEqual(body.content.slice(2).map(item => item.image_url?.url), LOOKS);
  assert.equal("model" in body, false);
  assert.equal("model_provider" in body, false);
  assert.equal(/fal\.ai|\bfal\b|1463/.test(posts[0].body), false);
  assert.deepEqual(seen, [419]);
  assert.equal(seen.includes(1463), false);
  assert.equal(done.credits, 418.85);
  assert.equal(done.blob.size, 4);
});

test("a local guide is uploaded, then one job carries the returned https address", async () => {
  const { call, calls } = queue();
  let uploads = 0;
  const wrapped = async (path: string, init?: RequestInit) => {
    if (path === "/upload") {
      uploads += 1;
      const download_url = uploads === 1 ? GUIDE : "https://storage.example/look-local.jpg";
      return new Response(JSON.stringify({ download_url }), { status: 200 });
    }
    return call(path, init);
  };
  const done = await sendBlockout({
    ...JOB,
    guideUrl: "blob:guide",
    guideFile: new Blob([Uint8Array.from([1, 2, 3])], { type: "video/mp4" }),
    looks: [{ file: new Blob([Uint8Array.from([255, 216, 255])], { type: "image/jpeg" }) }],
    call: wrapped,
    wait: async () => {},
  });
  assert.equal(done.sent, true);
  const posts = calls.filter(item => item.path.endsWith("/requests") && !item.path.includes("/requests/"));
  assert.equal(posts.length, 1);
  const body = JSON.parse(posts[0].body) as { content: { video_url?: { url: string }; image_url?: { url: string } }[] };
  assert.equal(body.content[1].video_url?.url, GUIDE);
  assert.equal(body.content[2].image_url?.url, "https://storage.example/look-local.jpg");
  assert.equal(uploads, 2);
});

test("402, a timeout and a refusal stay in plain words", async () => {
  const refuse = queue({ status: 500 });
  await assert.rejects(() => sendBlockout({ ...JOB, call: refuse.call }), (error: unknown) => {
    assert.equal(blockoutFailure(error).message.startsWith("Le routeur a refusé ce rendu."), true);
    return true;
  });
  const bare = queue({ status: 402 });
  await assert.rejects(() => sendBlockout({ ...JOB, call: bare.call }), (error: unknown) => {
    const view = blockoutFailure(error);
    assert.match(view.message, /HTTP 402/);
    assert.doesNotMatch(view.message, /1463/);
    return true;
  });
  const low = queue({ status: 402, errorType: "insufficient_credits" });
  await assert.rejects(() => sendBlockout({ ...JOB, call: low.call }), (error: unknown) => error instanceof RenderError && blockoutFailure(error).message === INSUFFICIENT_CREDITS_MESSAGE);
  const plan = queue({ status: 402, errorType: "subscription_required" });
  await assert.rejects(() => sendBlockout({ ...JOB, call: plan.call }), (error: unknown) => error instanceof RenderError && blockoutFailure(error).message === SUBSCRIPTION_REQUIRED_MESSAGE);
  const policy = queue({ status: 400, errorType: "content_policy_violation" });
  await assert.rejects(() => sendBlockout({ ...JOB, call: policy.call }), (error: unknown) => error instanceof RenderError && blockoutFailure(error).message === CONTENT_POLICY_MESSAGE);
  let tick = 0;
  const slow = queue();
  await assert.rejects(() => sendBlockout({
    ...JOB,
    call: slow.call,
    wait: async () => {},
    now: () => (tick++ === 0 ? 0 : 11 * 60 * 1000),
  }), (error: unknown) => error instanceof RenderError && blockoutFailure(error).message === "Le rendu dépasse la durée permise.");
});

test("a chosen music track is uploaded once and sent as reference_audio", async () => {
  const { call, calls } = queue();
  let uploads = 0;
  const wrapped = async (path: string, init?: RequestInit) => {
    if (path === "/upload") {
      uploads += 1;
      const type = new Headers(init?.headers).get("content-type");
      assert.equal(type, "audio/mpeg");
      assert.equal(new Headers(init?.headers).get("x-uttu-file-name"), "track.mp3");
      return new Response(JSON.stringify({ download_url: "https://storage.example/track.mp3" }), { status: 200 });
    }
    return call(path, init);
  };
  const done = await sendBlockout({
    ...JOB,
    looks: [],
    audioFile: new Blob([Uint8Array.from([1, 2, 3])], { type: "audio/mpeg" }),
    call: wrapped,
    wait: async () => {},
  });
  assert.equal(done.sent, true);
  assert.equal(uploads, 1);
  const posts = calls.filter(item => item.path === `/v2/models/${BLOCKOUT_MODEL}/requests`);
  assert.equal(posts.length, 1);
  const body = JSON.parse(posts[0].body) as {
    generate_audio?: boolean;
    model?: unknown;
    model_provider?: unknown;
    content: { role?: string; audio_url?: { url: string } }[];
  };
  assert.equal(body.generate_audio, false);
  assert.equal(body.content.at(-1)?.role, "reference_audio");
  assert.equal(body.content.at(-1)?.audio_url?.url, "https://storage.example/track.mp3");
  assert.equal("model" in body, false);
  assert.equal("model_provider" in body, false);
  assert.equal(/fal\.ai|\bfal\b|1463/.test(posts[0].body), false);
});

test("an unreadable studio file sends no POST", async () => {
  let posts = 0;
  const step = await blockoutSendStep({
    load: () => loadBlockoutSend({
      guide: { url: "blob:guide", name: "guide.mp4" },
      looks: [{ url: "blob:look", name: "look.jpg" }],
      read: async () => { throw new Error("404"); },
    }),
    run: async () => { posts += 1; return { sent: true as const }; },
  });
  assert.deepEqual(step, { kind: "unreadable" });
  assert.equal(posts, 0);
});

test("a track the model cannot take is not posted", async () => {
  let posts = 0;
  const format = await blockoutSendStep({
    load: async () => ({ guide: new Blob([Uint8Array.from([1])], { type: "video/mp4" }), looks: [], music: new Blob([Uint8Array.from([1])], { type: "audio/ogg" }) }),
    musicCheck: { type: "audio/ogg", name: "room.ogg", seconds: 8 },
    run: async () => { posts += 1; return { sent: true as const }; },
  });
  assert.deepEqual(format, { kind: "music", reason: "format" });
  const short = await blockoutSendStep({
    load: async () => ({ guide: new Blob([Uint8Array.from([1])], { type: "video/mp4" }), looks: [], music: new Blob([Uint8Array.from([1])], { type: "audio/mpeg" }) }),
    musicCheck: { type: "audio/mpeg", name: "room.mp3", seconds: 1 },
    run: async () => { posts += 1; return { sent: true as const }; },
  });
  assert.deepEqual(short, { kind: "music", reason: "length" });
  const heavy = await blockoutSendStep({
    load: async () => ({ guide: new Blob([Uint8Array.from([1])], { type: "video/mp4" }), looks: [], music: new Blob([Uint8Array.from([1])], { type: "audio/mpeg" }) }),
    musicCheck: { type: "audio/mpeg", name: "room.mp3", seconds: 12, bytes: ROUTER_AUDIO_MAX + 1 },
    run: async () => { posts += 1; return { sent: true as const }; },
  });
  assert.deepEqual(heavy, { kind: "music", reason: "size" });
  assert.equal(posts, 0);
});

test("the confirm control asks, and only the send control can run the job", () => {
  const sheet = readFileSync(new URL("../src/components/app/blockout-sheet.tsx", import.meta.url), "utf8");
  const confirm = sheet.match(/<button[^>]*data-blockout-confirm[\s\S]*?<\/button>/);
  assert.ok(confirm);
  assert.equal(confirm[0].includes("runBlockout"), false);
  assert.equal(confirm[0].includes("sendBlockout"), false);
  assert.match(sheet, /data-blockout-send/);
  assert.match(sheet, /runBlockout\(/);
  assert.match(sheet, /catch \(error\)/);
  assert.match(sheet, /blockout\.fileUnreadable/);
  assert.match(sheet, /blockoutScrollBehavior/);
  assert.match(sheet, /prefers-reduced-motion/);
  assert.match(sheet, /data-blockout-music-why/);
  assert.match(sheet, /if \(musicProblem\)/);
  assert.match(sheet, /onLoadedMetadata/);
  assert.match(sheet, /Intl\.NumberFormat\(locale/);
  assert.equal(sheet.includes("toFixed"), false);
  const css = readFileSync(new URL("../src/components/app/blockout-sheet.css", import.meta.url), "utf8");
  assert.match(css, /aspect-ratio:\s*16\s*\/\s*9/);
  assert.equal(blockoutScrollBehavior(false), "smooth");
  assert.equal(blockoutScrollBehavior(true), "auto");
  assert.equal(sheet.includes("1463"), false);
  assert.equal(sheet.includes("model_provider"), false);
  for (const locale of ["en", "fr", "de", "es"]) {
    const blockout = JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), "utf8")).blockout as Record<string, string>;
    assert.equal(blockout.fileUnreadable.length > 0, true);
    assert.equal(blockout.musicFormat.length > 0, true);
    assert.equal(blockout.musicLength.length > 0, true);
    assert.match(blockout.musicSize, /\{n\}/);
    assert.doesNotMatch(`${blockout.fileUnreadable} ${blockout.musicFormat} ${blockout.musicLength} ${blockout.musicSize}`, /Mira|\bAAA\b|\bfal\b/i);
  }
  const fr = JSON.parse(readFileSync(new URL("../messages/fr.json", import.meta.url), "utf8")).blockout as Record<string, string>;
  assert.match(fr.fileUnreadable, /\bTon\b/);
  assert.match(fr.musicFormat, /\bChoisis\b/);
  assert.match(fr.musicSize, /\bGarde\b/);
  assert.doesNotMatch(`${fr.fileUnreadable} ${fr.musicFormat} ${fr.musicLength} ${fr.musicSize}`, /\b(vous|votre|vos)\b/i);
});
