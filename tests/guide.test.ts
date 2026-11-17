import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { GUIDE_HOME } from "../src/lib/guide/home-copy.ts";

const FORBIDDEN = /\b(free|gratuit|gratis|kostenlos|mira)\b/i;

describe("guide", () => {
  it("no five-step pipeline, estimated costs, and no free or Mira", () => {
    for (const [locale, copy] of Object.entries(GUIDE_HOME)) {
      const text = JSON.stringify(copy);
      assert.equal(FORBIDDEN.test(text), false, locale);
      assert.equal("steps" in copy, false, locale);
      assert.equal(copy.toc.some(item => item.id === "steps"), false, locale);
      assert.doesNotMatch(text, /#personnage|#prise|#scene|#montage|#finaliser|\/studio\/cgi/, locale);
      assert.ok(copy.costs.every(row => /estim|geschätzt|render|rendu/i.test(row.price)), locale);
      assert.equal(copy.faq.some(item => /Nano Banana/.test(item.a)), false, locale);
      const sub = copy.faq.find(item => /subscription|abonnement|Abo|suscripci[oó]n/i.test(item.q));
      assert.ok(sub, locale);
      assert.match(sub.a, /ANIME/, locale);
      assert.match(sub.a, /cr[eé]dit|Credits/, locale);
      assert.doesNotMatch(sub.a, /from Standard|à partir de Standard|ab Standard|desde Standard/, locale);
      assert.equal(copy.alpha, "Alpha", locale);
      const weave = copy.faq.find(item => item.q.includes("StoryWeave"));
      assert.ok(weave, locale);
      assert.match(weave.a, /\/storyboard/, locale);
      assert.doesNotMatch(weave.a, /coming soon|bientôt|kommt bald|pronto|en camino/i, locale);
    }
    const faq = JSON.parse(readFileSync("messages/en.json", "utf8")).uttu.faq;
    assert.match(faq.tabs.a, /five steps/);
    assert.equal(faq.bubble.a.includes("Nano Banana"), false);
    assert.match(readFileSync("src/app/sitemap.ts", "utf8"), /\/guide/);
  });
});
