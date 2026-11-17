import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { creditQuote } from "../src/lib/router/catalog.ts";
import { OUTILS, outilParId } from "../src/lib/outils/catalogue.ts";
import { modelPrice, modelPriceLabel, pricePhrase } from "../src/lib/outils/model-label.ts";
import { outilQuote } from "../src/lib/outils/quote.ts";

const kling = outilParId("vid-levres")!;
const reframe = outilParId("vid-recadrer")!;
const edit = outilParId("ret-modifier")!;
const gpu = outilParId("vid-ltx-image")!;
const motion = outilParId("vid-genjutsu")!;

describe("model price label", () => {
  it("writes Kling lip-sync as a per-run estimate from the quote, never a second table", () => {
    const price = modelPrice(kling);
    assert.ok(price);
    assert.equal(price.unit, "run");
    assert.equal(price.credits, outilQuote(kling)?.credits);
    assert.equal(price.credits, creditQuote("vid-levres")?.credits);
    assert.equal(modelPriceLabel("Kling lip-sync", price, "en"), "Kling lip-sync · ≈ 14.77 credits estimated");
    assert.doesNotMatch(modelPriceLabel("Kling lip-sync", price, "en"), /\bAAA\b/);
  });

  it("writes a per-second model as its rate until a length arrives, then the live total", () => {
    const rate = modelPrice(reframe);
    assert.equal(rate?.unit, "second");
    assert.equal(rate?.credits, creditQuote("vid-recadrer", { seconds: 1 })?.credits);
    assert.equal(pricePhrase(rate!.credits, "second", "en"), "≈ 25.32 credits estimated per second");
    const five = modelPrice(reframe, { seconds: 5 });
    const ten = modelPrice(reframe, { seconds: 10 });
    assert.equal(five?.unit, "run");
    assert.equal(five?.credits, outilQuote(reframe, { seconds: 5 })?.credits);
    assert.notEqual(five?.credits, ten?.credits);
    assert.equal(ten?.credits, outilQuote(reframe, { seconds: 10 })?.credits);
  });

  it("follows the reference-image count the edit quote already uses", () => {
    const one = modelPrice(edit, { images: 1 });
    const three = modelPrice(edit, { images: 3 });
    assert.equal(one?.unit, "image");
    assert.equal(one?.credits, outilQuote(edit, { images: 1 })?.credits);
    assert.equal(three?.credits, outilQuote(edit, { images: 3 })?.credits);
    assert.ok(three && one && three.credits > one.credits);
    assert.match(modelPriceLabel("Seedream 5.5", one, "en"), /per image$/);
  });

  it("changes the Genjutsu rate with resolution, from the same quote", () => {
    const small = modelPrice(motion, { resolution: "480p" });
    const large = modelPrice(motion, { resolution: "1080p" });
    assert.equal(small?.unit, "second");
    assert.notEqual(small?.credits, large?.credits);
    const clip = modelPrice(motion, { seconds: 8, resolution: "720p" });
    assert.equal(clip?.credits, outilQuote(motion, { seconds: 8, resolution: "720p" })?.credits);
    assert.equal(clip?.unit, "run");
  });

  it("uses the GPU row for a model that is not on the credits catalogue", () => {
    assert.equal(creditQuote("vid-ltx-image"), null);
    const price = modelPrice(gpu);
    assert.equal(price?.credits, outilQuote(gpu)?.credits);
    assert.match(modelPriceLabel("From your pictures", price, "en"), /≈ \d+ credits estimated$/);
  });

  it("keeps every quoted tool on that same figure", () => {
    const options = { seconds: 5, prompt: "hello", images: 2, resolution: "720p" as const };
    for (const outil of OUTILS) {
      if (outil.bientot) continue;
      const quote = outilQuote(outil, options);
      if (!quote) continue;
      assert.equal(modelPrice(outil, options)?.credits, quote.credits, outil.id);
    }
  });

  it("localises the phrase in EN, FR, DE and ES, and defaults to English", () => {
    assert.equal(pricePhrase(14.77, "run", "fr"), "≈ 14,77 crédits estimés");
    assert.equal(pricePhrase(25.32, "second", "de"), "≈ 25,32 Credits geschätzt pro Sekunde");
    assert.equal(pricePhrase(1.5, "image", "es"), "≈ 1,5 créditos estimados por imagen");
    assert.equal(pricePhrase(14.77, "run", "en"), "≈ 14.77 credits estimated");
    assert.equal(pricePhrase(14.77, "run"), pricePhrase(14.77, "run", "en"));
    assert.equal(pricePhrase(14.77, "run", "ja"), pricePhrase(14.77, "run", "en"));
    assert.equal(modelPriceLabel("Kling", null, "fr"), "Kling");
  });

  it("writes credit in the singular where each language does: French below 2, the others for exactly 1", () => {
    assert.equal(pricePhrase(1, "run", "fr"), "≈ 1 crédit estimé");
    assert.equal(pricePhrase(1.5, "run", "fr"), "≈ 1,5 crédit estimé");
    assert.equal(pricePhrase(2, "run", "fr"), "≈ 2 crédits estimés");
    assert.equal(pricePhrase(1, "run", "en"), "≈ 1 credit estimated");
    assert.equal(pricePhrase(1.5, "run", "en"), "≈ 1.5 credits estimated");
    assert.equal(pricePhrase(1, "image", "de"), "≈ 1 Credit geschätzt pro Bild");
    assert.equal(pricePhrase(1.5, "run", "de"), "≈ 1,5 Credits geschätzt");
    assert.equal(pricePhrase(1, "second", "es"), "≈ 1 crédito estimado por segundo");
    assert.equal(pricePhrase(1.5, "run", "es"), "≈ 1,5 créditos estimados");
  });
});
