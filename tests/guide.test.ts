import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { guideCosts } from "../src/lib/guide/costs.ts";
import { GUIDE_HOME } from "../src/lib/guide/home-copy.ts";
import { LOCALES } from "../src/lib/i18n/config.ts";
import { DEFAULT_PREFS, filtreOutils } from "../src/lib/studio-prefs.ts";
import { optionPrice, tasksFor } from "../src/lib/outils/tasks.ts";

const FORBIDDEN = /\b(free|gratuit|gratis|kostenlos|mira)\b/i;

describe("guide", () => {
  it("no five-step pipeline, estimated costs, and no free or Mira", () => {
    for (const [locale, copy] of Object.entries(GUIDE_HOME)) {
      const text = JSON.stringify(copy);
      assert.equal(FORBIDDEN.test(text), false, locale);
      assert.equal("steps" in copy, false, locale);
      assert.equal(copy.toc.some(item => item.id === "steps"), false, locale);
      assert.deepEqual(copy.toc.map(item => item.id), ["start", "costs", "faq", "sheet", "cgi", "look"], locale);
      assert.doesNotMatch(`${copy.cgiBody} ${copy.lookBody}`, /Klein|anamorphic|rack focus|LoRA|LTX/, locale);
      assert.doesNotMatch(text, /#personnage|#prise|#scene|#montage|#finaliser|\/studio\/cgi/, locale);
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
    assert.doesNotMatch(faq.tabs.a, /five steps/);
    assert.match(faq.tabs.a, /no pipeline of steps/);
    assert.equal(faq.bubble.a.includes("Nano Banana"), false);
    assert.match(readFileSync("src/app/sitemap.ts", "utf8"), /\/guide/);
  });

  it("the price table is read from Tools: each row is a card and the price its row shows", () => {
    const costs = guideCosts();
    assert.deepEqual(costs.map(row => row.id), ["create-image", "video-from-words", "voice", "enlarge-image", "enlarge-video"]);
    const tasks = tasksFor(filtreOutils(DEFAULT_PREFS));
    for (const row of costs) {
      const first = tasks.find(task => task.id === row.id)!.options.find(option => option.billing === "credits")!;
      for (const lang of LOCALES) {
        assert.equal(row.price[lang], optionPrice(first, lang), `${row.id} ${lang}`);
        assert.match(row.price[lang], /^≈ .*(estimated|estimés?|geschätzt|estimados?)/, `${row.id} ${lang}`);
      }
    }
  });
});
