import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { outilsAbonnement } from "../src/lib/outils/access.ts";
import { intentDe, outilsPublics } from "../src/lib/outils/catalogue.ts";
import { CATEGORIES, CATEGORY, CATEGORY_OF_SECTION, isCategory } from "../src/lib/outils/categories.ts";
import { MONTAGE_CARD, TASKS, tasksFor } from "../src/lib/outils/tasks.ts";
import { REPERAGE_ID } from "../src/lib/outils/vignettes.ts";
import { ownJobs, subscriptionJobs } from "../src/lib/workflow-import/jobs.ts";
import { LOCALES } from "../src/lib/i18n/config.ts";

const CREDITS = { creditsOnly: true, nanoBanana: false };
const OPEN = { openWeightsOnly: true, nanoBanana: false };

/** Every card the credits build could list: catalogue intents, subscription intents, imported jobs, scouting and montage. */
function everyCard(filtre: typeof CREDITS | typeof OPEN): string[] {
  const heads = [...outilsPublics(filtre), ...outilsAbonnement(filtre)].map(item => intentDe(item.id));
  const jobs = "openWeightsOnly" in filtre ? [] : [...ownJobs(), ...subscriptionJobs()].map(job => job.id);
  return [...new Set([...heads, ...jobs, REPERAGE_ID, MONTAGE_CARD])];
}

describe("tools tasks", () => {
  it("has six categories and sixty task cards with unique ids", () => {
    assert.deepEqual([...CATEGORIES], ["make-image", "fix-image", "make-video", "fix-video", "sound", "3d"]);
    assert.equal(TASKS.length, 60);
    assert.equal(new Set(TASKS.map(task => task.id)).size, TASKS.length);
    const counts = CATEGORIES.map(id => tasksFor(CREDITS).filter(task => task.category === id).length);
    assert.deepEqual(counts, [12, 14, 9, 11, 10, 4]);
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

  it("puts the cheapest model first and the Comfy subscription last", () => {
    for (const task of tasksFor(CREDITS)) {
      const paid = task.options.filter(option => option.billing !== "subscription");
      const subscribed = task.options.slice(paid.length);
      assert.equal(subscribed.every(option => option.billing === "subscription"), true, task.id);
      for (let index = 1; index < paid.length; index += 1) {
        assert.ok((paid[index - 1].credits ?? Infinity) <= (paid[index].credits ?? Infinity), `${task.id}: ${paid[index - 1].card} before ${paid[index].card}`);
      }
    }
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
      if (source.kind === "outil" && option.billing !== "subscription") assert.equal(option.billing, source.offer === source.outil ? "credits" : "cloud", option.card);
    }
    const retouch = tasksFor(CREDITS).find(task => task.id === "retouch")!;
    assert.deepEqual(retouch.options.map(option => [option.card, option.billing]), [["ret-modifier", "credits"], ["edit-with-reference", "cloud"]]);
    assert.equal(options.filter(option => option.billing === "cloud").length, 45);
    assert.equal(options.filter(option => option.billing === "subscription").length, 26);
  });

  it("marks scouting and montage as free", () => {
    const free = tasksFor(CREDITS).flatMap(task => task.options).filter(option => option.billing === "free");
    assert.deepEqual(free.map(option => option.card).sort(), [MONTAGE_CARD, REPERAGE_ID].sort());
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
