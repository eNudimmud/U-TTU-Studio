import { test } from "node:test";
import assert from "node:assert/strict";
import { knowledge } from "../scripts/agent-knowledge.mjs";
import { CATEGORIES } from "../src/lib/outils/categories.ts";
import { MONTAGE_CARD, optionTool, tasksFor } from "../src/lib/outils/tasks.ts";
import { DEFAULT_PREFS, filtreOutils } from "../src/lib/studio-prefs.ts";
import { STUDIO_PLACES, placeHref } from "../src/lib/studio-route.ts";
import { NOMBRE_OUTILS_CREDITS, OUTILS_HORS_CATALOGUE } from "../src/lib/outils/nombre.ts";
import { UTTU_LOCALES, type Knowledge } from "../src/lib/agent/uttu.ts";

const SHA = "0123456789abcdef0123456789abcdef01234567";

test("the knowledge pack is deterministic for one commit", () => {
  assert.equal(JSON.stringify(knowledge(SHA, false)), JSON.stringify(knowledge(SHA, false)));
});

test("the knowledge pack carries the commit and stays small", () => {
  const k = knowledge(SHA, false) as Knowledge;
  assert.equal(k.schema, 2);
  assert.equal(k.version.sha, SHA);
  assert.equal(k.version.short, SHA.slice(0, 7));
  const bytes = Buffer.byteLength(JSON.stringify(k));
  assert.ok(bytes < 140_000, `knowledge.json is ${bytes} bytes`);
});

test("the knowledge pack covers the four languages with the same entries", () => {
  const k = knowledge(SHA, false) as Knowledge;
  const faq = (l: (typeof UTTU_LOCALES)[number]) => k.locales[l].faq.map(f => f.id).join();
  for (const l of UTTU_LOCALES) {
    assert.ok(k.locales[l], l);
    assert.equal(faq(l), faq("fr"), `${l} FAQ ids`);
    assert.ok(k.locales[l].faq.length >= 15, `${l} FAQ size`);
  }
  assert.deepEqual(k.places, STUDIO_PLACES.map(id => ({ id, href: placeHref(id) })));
  assert.ok(k.docs.length >= 3);
});

// Uttu's Tools knowledge is the Tools page itself: same categories, same cards, same models in the
// same order, same addresses, for each build (credits, open weights). Drift here means Uttu is stale.
for (const gpu of [false, true]) test(`Uttu knows exactly the Tools page (${gpu ? "open weights" : "credits"} build)`, () => {
  const k = knowledge(SHA, false, gpu) as Knowledge;
  const tasks = tasksFor(filtreOutils(DEFAULT_PREFS, false, gpu));
  assert.deepEqual(k.categories.map(c => [c.id, c.href]), CATEGORIES.map(id => [id, `/studio#outils/${id}`]));
  assert.deepEqual(k.tasks.map(t => [t.id, t.category]), tasks.map(t => [t.id, t.category]));
  for (const [i, task] of tasks.entries()) {
    const known = k.tasks[i];
    assert.deepEqual(known.options.map(o => [o.tool, o.billing, o.href]), task.options.map(o => [optionTool(o), o.billing, `/studio#outils/${optionTool(o)}`]), task.id);
    assert.equal(known.href, known.options[0].href, task.id);
    for (const l of UTTU_LOCALES) {
      assert.equal(k.locales[l].tasks[task.id].title, task.title[l], `${l} ${task.id}`);
      assert.equal(k.locales[l].tasks[task.id].options.length, task.options.length, `${l} ${task.id}`);
    }
  }
  if (!gpu) assert.equal(k.tasks.length, 61);
  // The Montage tool is a Tools card, opened at #outils/montage.
  assert.equal(MONTAGE_CARD, "montage");
  assert.equal(k.tasks.find(t => t.options.some(o => o.tool === MONTAGE_CARD))?.href, "/studio#outils/montage");
});

test("Uttu links only to live places: no retired step, no composer", () => {
  const k = knowledge(SHA, false) as Knowledge;
  const hrefs = [...k.places, ...k.categories, ...k.tasks, ...k.tasks.flatMap(t => t.options)].map(item => item.href);
  for (const href of hrefs) assert.match(href, /^(\/studio(#outils\/[\w-]+)?|\/mon-studio|\/guide)$/, href);
  const retired = /five steps|cinq étapes|fünf Schritte|cinco pasos|Works with credits|\{\w+\}/i;
  for (const l of UTTU_LOCALES) {
    for (const f of k.locales[l].faq) assert.doesNotMatch(f.a, retired, `${l} faq ${f.id}`);
    for (const p of Object.values(k.locales[l].places)) assert.doesNotMatch(p.line, retired, l);
  }
});

test("the credits catalogue quotes Router prices and the universe exception", () => {
  const k = knowledge(SHA, true, false) as Knowledge;
  // Only public, ready tools travel: what the studio shows.
  assert.equal(k.tools.length + OUTILS_HORS_CATALOGUE, NOMBRE_OUTILS_CREDITS);
  const klein = k.tools.find(tool => tool.id === "img-klein");
  assert.deepEqual(klein?.cost, [1.5, 1.5]);
  assert.equal(k.tools.some(tool => tool.id === "img-gpt"), false);
  for (const locale of UTTU_LOCALES) {
    const answer = k.locales[locale].faq.find(item => item.id === "subscription")?.a ?? "";
    assert.match(answer, /ANIME/);
    assert.doesNotMatch(answer, /from Standard|à partir de Standard|ab Standard|desde Standard/);
  }
  assert.equal(k.tools.some(tool => tool.id === "vid-genjutsu"), false);
});

test("the pack names no third-party render service", () => {
  const raw = JSON.stringify(knowledge(SHA, false));
  assert.doesNotMatch(raw, /\bfal\.ai\b|\bfal\.run\b/i);
});
