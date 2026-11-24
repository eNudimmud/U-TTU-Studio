import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { outilsAbonnement } from "../src/lib/outils/access.ts";
import { intentDe, outilsPublics } from "../src/lib/outils/catalogue.ts";
import { CATEGORIES, CATEGORY, CATEGORY_OF_SECTION, isCategory } from "../src/lib/outils/categories.ts";
import { BLOCKOUT_CARD, MONTAGE_CARD, TASKS, cardHeading, optionModel, optionPrice, tasksFor } from "../src/lib/outils/tasks.ts";
import { REPERAGE_ID } from "../src/lib/outils/vignettes.ts";
import { ownJobs, subscriptionJobs } from "../src/lib/workflow-import/jobs.ts";
import { LOCALES } from "../src/lib/i18n/config.ts";

const CREDITS = { creditsOnly: true, nanoBanana: false };
const OPEN = { openWeightsOnly: true, nanoBanana: false };

/** Every card the credits build could list: catalogue intents, subscription intents, imported jobs, scouting and montage. */
function everyCard(filtre: typeof CREDITS | typeof OPEN): string[] {
  const heads = [...outilsPublics(filtre), ...outilsAbonnement(filtre)].map(item => intentDe(item.id));
  const jobs = "openWeightsOnly" in filtre ? [] : [...ownJobs(), ...subscriptionJobs()].map(job => job.id);
  const extra = [REPERAGE_ID, MONTAGE_CARD];
  if (!("openWeightsOnly" in filtre)) extra.push(BLOCKOUT_CARD);
  return [...new Set([...heads, ...jobs, ...extra])];
}

describe("tools tasks", () => {
  it("uses one name per card, the same name the tool opens with", () => {
    for (const lang of LOCALES) {
      const seen = new Map<string, string>();
      for (const task of TASKS) {
        const title = task.title[lang];
        assert.equal(seen.has(title), false, `${lang}: ${title} on ${seen.get(title)} and ${task.id}`);
        seen.set(title, task.id);
        for (const option of task.options) {
          const heading = cardHeading(option.card, lang);
          assert.equal(heading?.title, title, option.card);
          assert.equal(heading?.line, task.line[lang], option.card);
        }
      }
    }
    assert.equal(cardHeading("img-seedream", "fr")?.title, "Créer une image");
    assert.equal(cardHeading("thumbnail", "fr")?.title, "Miniature vidéo");
    assert.notEqual(cardHeading("vid-recadrer", "fr")?.title, cardHeading("ret-elargir", "fr")?.title);
  });

  it("has six categories and sixty-one task cards with unique ids", () => {
    assert.deepEqual([...CATEGORIES], ["make-image", "fix-image", "3d", "make-video", "fix-video", "sound"]);
    assert.equal(TASKS.length, 61);
    assert.equal(new Set(TASKS.map(task => task.id)).size, TASKS.length);
    const counts = CATEGORIES.map(id => tasksFor(CREDITS).filter(task => task.category === id).length);
    assert.deepEqual(counts, [11, 14, 6, 9, 12, 9]);
  });

  it("lists every card of the credits build exactly once, subscription ones inside their task", () => {
    const options = tasksFor(CREDITS).flatMap(task => task.options.map(option => option.card));
    assert.equal(new Set(options).size, options.length, "an option appears in two tasks");
    assert.deepEqual([...options].sort(), everyCard(CREDITS).sort());
  });

  it("names each option once across the whole table, and every one runs in some build", () => {
    const cards = TASKS.flatMap(task => task.options.map(option => option.card));
    assert.equal(new Set(cards).size, cards.length);
    const runnable = new Set([...everyCard(CREDITS), ...everyCard(OPEN)]);
    for (const card of cards) assert.equal(runnable.has(card), true, card);
  });

  it("keeps every open-weights card and drops imported jobs there", () => {
    const tasks = tasksFor(OPEN);
    const options = tasks.flatMap(task => task.options);
    assert.deepEqual(options.map(option => option.card).sort(), everyCard(OPEN).sort());
    assert.equal(options.some(option => option.source.kind === "job"), false);
  });

  it("puts credits-only models first, then Cloud workflows, then the Comfy subscription, cheapest first in each", () => {
    const group = { free: 0, credits: 0, cloud: 1, subscription: 2 } as const;
    for (const task of tasksFor(CREDITS)) {
      for (let index = 1; index < task.options.length; index += 1) {
        const [before, after] = [task.options[index - 1], task.options[index]];
        assert.ok(group[before.billing] <= group[after.billing], `${task.id}: ${before.card} before ${after.card}`);
        if (group[before.billing] === group[after.billing] && before.billing !== "subscription") {
          assert.ok((before.credits ?? Infinity) <= (after.credits ?? Infinity), `${task.id}: ${before.card} before ${after.card}`);
        }
      }
      // 22.11 audit P0-2: a card whose job has a Router model opens on it.
      if (task.options.some(option => option.billing === "credits")) assert.equal(task.options[0].billing === "credits" || task.options[0].billing === "free", true, task.id);
    }
    const voice = tasksFor(CREDITS).find(task => task.id === "voice")!;
    assert.deepEqual(voice.options.map(option => option.billing), ["credits"]);
    const dialogue = tasksFor(CREDITS).find(task => task.id === "dialogue")!;
    assert.deepEqual(dialogue.options.map(option => option.billing), ["credits"]);
    const image = tasksFor(CREDITS).find(task => task.id === "create-image")!;
    assert.equal(image.options[0].card, "img-klein");
    const music = tasksFor(CREDITS).find(task => task.id === "music")!;
    assert.deepEqual(music.options.map(option => option.billing), ["cloud", "subscription", "subscription"]);
  });

  // 22.11 audit P0-1: Comfy Cloud queues a workflow only for an account with an active Cloud
  // subscription, partner nodes included. Only a Router option runs on credits alone.
  it("marks a Router option as credits and every Comfy Cloud workflow as cloud", () => {
    const options = tasksFor(CREDITS).flatMap(task => task.options);
    for (const option of options) {
      const source = option.source;
      if (source.kind === "job") assert.equal(option.billing, source.job.gpu ? "subscription" : "cloud", option.card);
      if (source.kind === "outil") assert.notEqual(option.billing, "cloud", option.card);
    }
    const retouch = tasksFor(CREDITS).find(task => task.id === "retouch")!;
    assert.deepEqual(retouch.options.map(option => [option.card, option.billing]), [["ret-modifier", "credits"], ["edit-with-reference", "cloud"]]);
    assert.equal(options.filter(option => option.billing === "cloud").length, 44);
    assert.equal(options.filter(option => option.billing === "subscription").length, 26);
    const onlySub = tasksFor(CREDITS).filter(task => task.options.every(option => option.billing === "subscription"));
    assert.equal(onlySub.length, 6);
    for (const task of onlySub) {
      for (const option of task.options) {
        assert.match(optionPrice(option, "en") ?? "", /^≈ .+ credits? estimated$/, option.card);
        assert.match(optionPrice(option, "fr") ?? "", /≈ .+ crédits? estimés?/, option.card);
      }
    }
    const unquoted = options.filter(option => option.billing === "subscription" && optionPrice(option, "en") === null);
    assert.equal(unquoted.length, 1);
  });

  it("marks montage as free, and scouting by the set it creates afterwards", () => {
    const free = tasksFor(CREDITS).flatMap(task => task.options).filter(option => option.billing === "free");
    assert.deepEqual(free.map(option => option.card), [MONTAGE_CARD]);
    const scout = tasksFor(CREDITS).find(task => task.id === "scout")!;
    assert.equal(scout.options[0].billing, "cloud");
    assert.equal(scout.options[0].credits, 13);
    assert.equal(optionModel(scout.options[0], "en", key => (key === "rep3d.model" ? "Nano Banana 2.1" : undefined)), "Nano Banana 2.1");
    assert.match(optionPrice(scout.options[0], "en") ?? "", /^≈ .+ credits estimated$/);
    const blockout = tasksFor(CREDITS).find(task => task.id === "render-blockout")!;
    assert.match(blockout.keywords ?? "", /blockout/);
    assert.match(blockout.keywords ?? "", /3D/);
    assert.equal(blockout.category, "3d");
    for (const lang of ["en", "fr", "de", "es"] as const) assert.equal(blockout.title[lang], "BlockOut");
    const threeD = tasksFor(CREDITS).filter(task => task.category === "3d").map(task => task.id);
    assert.deepEqual(threeD.slice(0, 2), ["scout", "render-blockout"], "BlockOut sits right after scouting");
  });

  it("writes every title, line, hint and category in the four languages", () => {
    const copies = [
      ...Object.values(CATEGORY).flatMap(item => [item.title, item.line, item.short]),
      ...TASKS.flatMap(task => [task.title, task.line, ...task.options.flatMap(option => option.hint ? [option.hint] : [])]),
    ];
    for (const copy of copies) for (const locale of LOCALES) assert.ok(copy[locale]?.trim(), `${copy.en} (${locale})`);
  });

  it("sends each old section id to a category, and leaves #outils/montage to the Montage tool", () => {
    for (const id of ["creer", "cast", "set", "3d", "video", "retoucher", "son", "finish"]) {
      assert.equal(isCategory(CATEGORY_OF_SECTION[id]), true, id);
    }
    assert.equal(Object.hasOwn(CATEGORY_OF_SECTION, "montage"), false, "#outils/montage opens the Montage tool");
  });
});
