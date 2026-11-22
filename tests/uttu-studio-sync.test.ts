import { test } from "node:test";
import assert from "node:assert/strict";
import { knowledge } from "../scripts/agent-knowledge.mjs";
import { OUTILS } from "../src/lib/outils/catalogue.ts";
import { optionPrice, optionTool, tasksFor } from "../src/lib/outils/tasks.ts";
import { DEFAULT_PREFS, filtreOutils } from "../src/lib/studio-prefs.ts";
import { UTTU_LOCALES, asksAboutStudio, searchFaq, type Knowledge } from "../src/lib/agent/uttu.ts";
import { GUIDE_FAQ, allowedTools, buildPack, routerBody } from "../src/lib/agent/uttu-comfy.ts";

// Uttu knows the studio from the Tools page itself: the same cards, the same models in the same
// order, the same prices the sheets write. A model that the page does not show is never named.
const k = knowledge("abcdef0123456789", false, false) as Knowledge;
const tasks = tasksFor(filtreOutils(DEFAULT_PREFS, false, false));
const shown = [...new Set(tasks.flatMap(task => task.options.map(optionTool)))];
const hidden = OUTILS.map(o => o.id).filter(id => !shown.includes(id));
const word = (id: string) => new RegExp(`(^|[^\\w-])${id.replace(/[-]/g, "\\-")}(?![\\w-])`);

test("sync: every model of every Tools card travels to the model, under its card, with the sheet's price", () => {
  assert.deepEqual([...allowedTools(k)].sort(), [...shown].sort());
  for (const locale of UTTU_LOCALES) {
    const lines = buildPack(k, locale, "?").split("\n");
    for (const task of tasks) {
      const card = lines.indexOf(`* ${task.title[locale]}: ${task.line[locale]}`);
      assert.ok(card > 0, `${locale} ${task.id} card`);
      task.options.forEach((option, index) => {
        const line = lines[card + 1 + index];
        assert.ok(line.startsWith(`  - ${optionTool(option)}: `), `${locale} ${task.id} option ${index}`);
        const price = option.billing === "credits" ? optionPrice(option, locale) : null;
        if (price) assert.ok(line.includes(`[${price}]`), `${locale} ${task.id} ${line}`);
        // A Comfy Cloud workflow also needs a Cloud subscription: Uttu reads it on the line.
        if (option.billing === "cloud") assert.match(line, / · Cloud\]/, `${locale} ${task.id} ${line}`);
      });
    }
  }
});

test("sync: no hidden tool is named to the model or accepted as an action", () => {
  assert.ok(hidden.length > 0);
  for (const locale of UTTU_LOCALES) {
    const pack = buildPack(k, locale, "Quel outil pour une vidéo ?");
    for (const id of hidden) assert.doesNotMatch(pack, word(id), `${locale} ${id}`);
    const body = routerBody(k, locale, "Quel outil ?", []);
    for (const id of hidden) assert.ok(!body.text.format.schema.properties.tool.enum.includes(id), id);
  }
});

test("sync: the pack has places and the Tools page, no retired step, and never calls a render free", () => {
  for (const locale of UTTU_LOCALES) {
    const pack = buildPack(k, locale, "?");
    assert.match(pack, /^PLACES/);
    assert.match(pack, /\nTOOLS PAGE /);
    assert.doesNotMatch(pack, /\n(STEPS|TABS) |#personnage|#scene|#prise|(?<!outils\/)#montage/);
    assert.doesNotMatch(pack, /\b(gratuit|gratuite|free|kostenlos|gratis)\b/i, locale);
  }
});

test("sync: the guide entries exist and always travel", () => {
  for (const locale of UTTU_LOCALES) {
    const faq = k.locales[locale].faq;
    const pack = buildPack(k, locale, "Hallo");
    for (const id of GUIDE_FAQ) {
      const entry = faq.find(f => f.id === id);
      assert.ok(entry, `${locale} ${id}`);
      assert.ok(pack.includes(`Q: ${entry.q}`), `${locale} ${id} not in the pack`);
    }
    assert.equal(faq.some(f => f.id === "prise5"), false, locale);
    const bubble = faq.find(f => f.id === "bubble")!.a;
    for (const engine of ["MiniMax H3", "LTX"]) assert.ok(bubble.includes(engine), `${locale} ${engine}`);
    assert.match(faq.find(f => f.id === "upload")!.a, /200/);
  }
});

test("sync: Uttu is the only guide, and no answer calls a render free", () => {
  for (const locale of UTTU_LOCALES) {
    const L = k.locales[locale];
    assert.doesNotMatch(JSON.stringify(L.faq), /\bMira\b/, locale);
    for (const f of L.faq) assert.doesNotMatch(f.a, /\b(gratuit|gratuite|gratuitement|free|kostenlos|gratis)\b/i, `${locale} ${f.id}`);
  }
});


test("sync: « where / which » questions go to the guide, even when they name a job", () => {
  assert.ok(asksAboutStudio("fr", "Où est le montage ?"));
  assert.ok(asksAboutStudio("fr", "Quels outils pour retoucher une vidéo ?"));
  assert.ok(asksAboutStudio("en", "Where do I edit my film?"));
  assert.ok(asksAboutStudio("de", "Wo ist der Schnitt?"));
  assert.ok(asksAboutStudio("es", "¿Dónde está el montaje?"));
  assert.equal(asksAboutStudio("fr", "Prépare trois prises de la scène du quai"), false);
  assert.equal(asksAboutStudio("en", "Make a portrait of Uttu"), false);
  const montage = searchFaq(k, "fr", "Où est le montage ?", 2);
  assert.equal(montage[0].id, "montage");
  assert.ok(montage.some(hit => hit.href === "/studio#outils/montage"), JSON.stringify(montage.map(h => h.href)));
  const fix = searchFaq(k, "fr", "Quels outils pour retoucher une vidéo ?", 1)[0];
  assert.equal(fix.kind, "category");
  assert.equal(fix.href, "/studio#outils/fix-video");
});
