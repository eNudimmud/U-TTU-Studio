import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { creditQuote, creditRoute } from "../src/lib/router/catalog.ts";
import type { CostRecord } from "../src/lib/credits.ts";
import { estimateCredits, honestQuote, quoteAllowsSpend } from "../src/lib/router/estimate.ts";
import { loadInvoices, rememberInvoice, saveInvoices } from "../src/lib/router/invoices.ts";
import {
  bflVideoEditCredits,
  briaVideoCredits,
  gptImageCredits,
  minimaxBaseCredits,
  seedanceBlockoutQuote,
  seedanceCredits,
  seedanceFromEnvelope,
  seedanceTokens,
} from "../src/lib/router/price-models.ts";
import { runRouterJob } from "../src/lib/router/run.ts";

const SEEDANCE = { outputSeconds: 5, referenceSeconds: 5, resolution: "720p", ratio: "16:9" };
const RUN = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";

function invoice(shown: number, billed: number, at: string, profile = "byteplus/dreamina-seedance-2-5-260628|720p|16:9|5|5|0"): CostRecord {
  return { profile, credits: billed, shown, displayed: Math.ceil(shown - 1e-9), gpuSeconds: null, at, model: "byteplus/dreamina-seedance-2-5-260628" };
}

test("Seedance 5 s at 720p with a 5 s guide is 216 900 tokens and 418.85 credits", () => {
  assert.equal(seedanceTokens(SEEDANCE), 216_900);
  assert.equal(seedanceCredits(SEEDANCE), 418.85);
  assert.equal(seedanceFromEnvelope(98.8416, 693.5386, 5, 5), 418.85);
});

test("1080p, a longer guide, and 4k do not reuse the 720p area scale", () => {
  const hd = seedanceCredits({ ...SEEDANCE, resolution: "1080p" });
  assert.equal(Math.round(hd), 1031);
  assert.ok(hd > 1000 && hd < 1040, String(hd));
  // The unmerged blockout quote scaled 720p by height² and priced 1080p at about 942.
  const scaled = Math.round(21690 * 5 * 2 * 1080 * 1080 / (720 * 720)) * 9.15 / 1e6 * 211;
  assert.ok(Math.abs(hd - scaled) > 50, `${hd} vs ${scaled}`);
  const guide = seedanceCredits({ ...SEEDANCE, referenceSeconds: 10 });
  assert.equal(Math.round(guide), 627);
  assert.notEqual(Math.round(guide), Math.round(seedanceCredits(SEEDANCE)));
  const fourK = seedanceCredits({ ...SEEDANCE, resolution: "4k" });
  assert.equal(fourK.toFixed(2), "1708.12");
  const block = seedanceBlockoutQuote({ outputSeconds: 5, referenceSeconds: 10, resolution: "720p" });
  assert.equal(block?.credits, guide);
  assert.equal(block?.tokens, 324_900);
});

test("a guide under 4 s pays for 4 s, which is the published floor and not yet an invoice", () => {
  const three = seedanceCredits({ ...SEEDANCE, referenceSeconds: 3 });
  const four = seedanceCredits({ ...SEEDANCE, referenceSeconds: 4 });
  assert.equal(three, four);
  assert.equal(three.toFixed(2), "377.14");
});

test("a Router range is rebuilt, and a formula outside that range blocks the paid button", () => {
  const facts = { model: "byteplus/dreamina-seedance-2-5-260628", outputSeconds: 5, referenceSeconds: 5, resolution: "720p", ratio: "16:9" };
  const quote = honestQuote({ estimate: { min_amount_cents: 98.8416, max_amount_cents: 693.5386 } }, facts, []);
  assert.equal(quote?.stale, false);
  if (!quote || quote.stale) return;
  assert.equal(quote.credits, 418.85);
  assert.equal(quote.displayed, 419);
  assert.equal(quote.basis, "first");
  assert.equal(quote.runs, 0);
  assert.equal(quote.ceiling, 440);
  assert.equal(quote.source, "range");
  assert.equal(quoteAllowsSpend(quote), true);
  assert.equal(estimateCredits({ estimate: { min_amount_cents: 98.8416, max_amount_cents: 693.5386 } }), null);
  const stale = honestQuote({ estimate: { min_amount_cents: 1, max_amount_cents: 2 } }, facts, []);
  assert.equal(stale?.stale, true);
  assert.equal(quoteAllowsSpend(stale), false);
});

test("three real 418.85 invoices show 419 and stop above 424", () => {
  const facts = { model: "byteplus/dreamina-seedance-2-5-260628", outputSeconds: 5, referenceSeconds: 5, resolution: "720p", ratio: "16:9" };
  const records = [invoice(418.85, 418.85, "2026-11-23T01:00:00.000Z"), invoice(418.85, 418.85, "2026-11-23T02:00:00.000Z"), invoice(418.85, 418.85, "2026-11-23T03:00:00.000Z")];
  const quote = honestQuote({ estimate: { min_amount_cents: 98.8416, max_amount_cents: 693.5386 } }, facts, records);
  assert.equal(quote?.stale, false);
  if (!quote || quote.stale) return;
  assert.equal(quote.displayed, 419);
  assert.equal(quote.ceiling, 424);
  assert.equal(quote.basis, "measured");
  assert.equal(quote.runs, 3);
  assert.equal(quote.drift, false);
});

test("calibration uses the last five header bills and ignores a balance delta", () => {
  const facts = { model: "byteplus/dreamina-seedance-2-5-260628", outputSeconds: 5, referenceSeconds: 5, resolution: "720p", ratio: "16:9" };
  const older = invoice(418.85, 200, "2026-11-01T00:00:00.000Z");
  const recent = [1, 2, 3, 4, 5].map(day => invoice(418.85, 418.85, `2026-11-2${day}T00:00:00.000Z`));
  const balance: CostRecord = { profile: recent[0].profile, credits: 9000, gpuSeconds: null, at: "2026-11-29T00:00:00.000Z" };
  const quote = honestQuote(null, facts, [older, ...recent, balance]);
  assert.equal(quote?.stale, false);
  if (!quote || quote.stale) return;
  assert.equal(quote.credits, 418.85);
  assert.equal(quote.runs, 5);
  const drifted = honestQuote(null, facts, [invoice(418.85, 500, "2026-11-23T04:00:00.000Z")]);
  if (!drifted || drifted.stale) assert.fail("expected a quote");
  assert.equal(drifted.drift, true);
  assert.ok(drifted.credits > 450);
});

test("an exact Router quote is kept, and not_quotable models add only the measured part", () => {
  assert.equal(estimateCredits({ estimate: { max_amount_cents: 0.7386 } }), 1.56);
  assert.equal(estimateCredits({ estimate: { credits: 1.19, max_amount_cents: 9 } }), 1.19);
  const exact = honestQuote({ estimate: { credits: 25.32 } }, { model: "veo/veo-3.1-lite-generate-001" }, []);
  if (!exact || exact.stale) assert.fail("expected an exact quote");
  assert.equal(exact.displayed, 25.32);
  assert.equal(exact.source, "exact");
  assert.equal(briaVideoCredits("erase", 4), 54.31);
  assert.equal(briaVideoCredits("background", 4), 42.2);
  assert.equal(minimaxBaseCredits(5), 94.95);
  assert.equal(bflVideoEditCredits(10), 90.5);
  assert.equal(gptImageCredits(0, 0, 1000), 9.05);
  const base = honestQuote({ estimate: { status: "not_quotable" } }, { model: "minimax/minimax-h3", outputSeconds: 5, referenceSeconds: 5 }, []);
  if (!base || base.stale) assert.fail("expected the quote without the video");
  assert.equal(base.credits, 94.95);
  assert.equal(base.basis, "first");
  assert.equal(base.source, "partial");
});

test("the shared quote uses the guide length, 1080p and 4k, and leaves the old card alone", () => {
  assert.equal(creditQuote("vid-seedance")?.credits, 349);
  const five = creditQuote("vid-seedance", { seconds: 5, referenceSeconds: 5, resolution: "720p" });
  assert.equal(five?.credits, 419);
  assert.equal(five?.high, 440);
  const guide = creditQuote("vid-seedance", { seconds: 5, referenceSeconds: 10 });
  assert.equal(guide?.credits, 628);
  assert.equal(creditQuote("vid-seedance", { seconds: 5, referenceSeconds: 5, resolution: "1080p" })?.credits, 1031);
  assert.equal(creditQuote("vid-seedance", { seconds: 5, referenceSeconds: 5, resolution: "4k" })?.credits, 1709);
  assert.equal(creditQuote("vid-restyle", { seconds: 5 })?.credits, 45.25);
  assert.equal(creditQuote("vid-restyle", { seconds: 5, referenceSeconds: 10 })?.credits, 91);
});

test("a Seedance render shows the rebuilt quote, not the Router maximum, and stores the header", async () => {
  const seen: number[] = [];
  let body = "";
  const done = await runRouterJob({
    route: creditRoute("vid-seedance")!,
    files: { prompt: "a street", aspect: "horizontal", seconds: 5, referenceSeconds: 5, resolution: "720p", videoUrl: "https://storage.example/guide.mp4" },
    wait: async () => {},
    onEstimate: credits => seen.push(credits),
    call: async (path, init) => {
      if (path.endsWith("/requests") && !path.includes("/requests/")) {
        body = String(init?.body ?? "");
        return new Response(JSON.stringify({
          request_id: RUN,
          estimate: { min_amount_cents: 98.8416, max_amount_cents: 693.5386 },
        }), { status: 201, headers: { "content-type": "application/json", "x-uttu-estimate-credits": "1463.37" } });
      }
      if (path.endsWith("/status")) return new Response(JSON.stringify({ status: "COMPLETED" }), { status: 200, headers: { "content-type": "application/json" } });
      return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200, headers: { "content-type": "video/mp4", "x-comfy-credits-used": "418.85" } });
    },
  });
  assert.deepEqual(seen, [419]);
  assert.equal(done.credits, 418.85);
  assert.equal(done.invoice?.shown, 418.85);
  assert.equal(done.invoice?.displayed, 419);
  assert.equal(body.includes("model_provider"), false);
  const quiet: number[] = [];
  await runRouterJob({
    route: creditRoute("vid-seedance")!,
    files: { prompt: "a street", aspect: "horizontal", seconds: 5, referenceSeconds: 5, resolution: "720p", videoUrl: "https://storage.example/guide.mp4" },
    wait: async () => {},
    onEstimate: credits => quiet.push(credits),
    call: async (path) => {
      if (path.endsWith("/requests") && !path.includes("/requests/")) {
        return new Response(JSON.stringify({ request_id: RUN, estimate: { min_amount_cents: 1, max_amount_cents: 2 } }), { status: 201, headers: { "content-type": "application/json" } });
      }
      if (path.endsWith("/status")) return new Response(JSON.stringify({ status: "COMPLETED" }), { status: 200, headers: { "content-type": "application/json" } });
      return new Response(new Uint8Array([1]), { status: 200, headers: { "content-type": "video/mp4", "x-uttu-estimate-credits": "1463.37" } });
    },
  });
  assert.deepEqual(quiet, []);
});

test("invoices remember five runs and never need a balance", () => {
  const memory = new Map<string, string>();
  const storage = { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => { memory.set(key, value); } };
  let records: CostRecord[] = [];
  for (let index = 0; index < 6; index += 1) records = rememberInvoice(records, invoice(418.85, 418.85, `2026-11-2${index}T00:00:00.000Z`));
  saveInvoices(storage, records);
  const loaded = loadInvoices(storage);
  assert.equal(loaded.length, 5);
  assert.equal(loaded[0]?.at, "2026-11-21T00:00:00.000Z");
  assert.equal(JSON.stringify(loaded).includes("balance"), false);
});

test("the pricing modules do not name a provider field or a fal host", () => {
  const source = ["src/lib/router/price-models.ts", "src/lib/router/estimate.ts", "src/lib/router/invoices.ts"].map(path => readFileSync(path, "utf8")).join("\n");
  assert.equal(source.includes("model_provider"), false);
  assert.equal(source.includes("fal/"), false);
  assert.equal(source.includes("fal.ai"), false);
});
