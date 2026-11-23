import { test } from "node:test";
import assert from "node:assert/strict";
import { knowledge } from "../scripts/agent-knowledge.mjs";
import { formatCr, localReply, simItems, simulate, simulateText, type Knowledge } from "../src/lib/agent/uttu.ts";

const k = knowledge("local", false) as Knowledge;
const cost = (id: string) => k.tools.find(t => t.id === id)!.cost!;

test("3 quick images + 2 voices uses the Tools prices, in every language", () => {
  const low = Math.floor((3 * cost("img-klein")[0] + 2 * cost("son-voix")[0]) * 10) / 10;
  const high = Math.ceil((3 * cost("img-klein")[1] + 2 * cost("son-voix")[1]) * 10) / 10;
  const cases = [
    ["fr", "Combien coûtent 3 images rapides + 2 voix ?"],
    ["en", "How much for 3 quick images + 2 voices?"],
    ["de", "Was kosten 3 schnelle Bilder + 2 Stimmen?"],
    ["es", "¿Cuánto cuestan 3 imágenes rápidas + 2 voces?"],
  ] as const;
  for (const [locale, q] of cases) {
    const sim = simulateText(k, locale, q);
    assert.ok(sim, `${locale}: ${q}`);
    assert.deepEqual(sim.lines.map(l => [l.item.id, l.qty]), [["img-klein", 3], ["son-voix", 2]], locale);
    assert.equal(sim.low, low, locale);
    assert.equal(sim.high, high, locale);
  }
});

test("number words and several separators are understood", () => {
  const sim = simulateText(k, "fr", "trois images rapides, deux voix et un bruitage : combien ?");
  assert.ok(sim);
  assert.deepEqual(sim.lines.map(l => [l.item.id, l.qty]), [["img-klein", 3], ["son-voix", 2], ["son-bruitage", 1]]);
});

test("actions and plain questions are not mistaken for a quote", () => {
  assert.equal(simulateText(k, "fr", "Prépare trois prises avec ce personnage"), null);
  assert.equal(simulateText(k, "fr", "détourer une image"), null);
  assert.equal(simulateText(k, "en", "what is the weather in Paris"), null);
  assert.equal(simulateText(k, "fr", "comment commencer ?"), null);
});

test("unknown items with a count are reported, never priced", () => {
  const sim = simulateText(k, "fr", "2 zèbres + 1 voix");
  assert.ok(sim);
  assert.deepEqual(sim.lines.map(l => l.item.id), ["son-voix"]);
  assert.equal(sim.unknown.length, 1);
});

test("only priced items of the studio can be picked", () => {
  for (const locale of ["fr", "en", "de", "es"] as const) {
    const items = simItems(k, locale);
    assert.ok(items.length > 10, locale);
    for (const item of items) assert.ok(item.cost[0] > 0 && item.cost[1] >= item.cost[0], `${locale}/${item.id}`);
  }
});

test("picks merge, and totals are bounded to one decimal", () => {
  const item = simItems(k, "fr").find(i => i.id === "img-klein")!;
  const sim = simulate([{ item, qty: 2 }, { item, qty: 1 }]);
  assert.equal(sim.lines.length, 1);
  assert.equal(sim.lines[0].qty, 3);
  assert.equal(sim.low, 3 * item.cost[0]);
  assert.deepEqual(simulate([]).lines, []);
});

test("a duration is not a count, and a moving photo is image-to-video", () => {
  const photo = simulateText(k, "fr", "Combien pour animer ma photo en vidéo de 5 s ?");
  assert.ok(photo);
  assert.deepEqual(photo.lines.map(l => [l.item.id, l.qty]), [["vid-wan", 1]]);
  const english = simulateText(k, "en", "How much to animate my photo for 5 seconds?");
  assert.ok(english);
  assert.deepEqual(english.lines.map(l => [l.item.id, l.qty]), [["vid-wan", 1]]);
  const takes = simulateText(k, "fr", "Combien coûtent 3 vidéos de 5 secondes ?");
  assert.ok(takes);
  assert.equal(takes.lines[0].item.id, "vid-texte");
  assert.equal(takes.lines[0].qty, 3);
  const longer = simulateText(k, "fr", "Combien pour agrandir une vidéo de 10 secondes ?");
  assert.ok(longer);
  assert.equal(longer.lines[0].item.id, "vid-finaliser");
  assert.equal(longer.lines[0].qty, 2);
});

test("a subscription question is free, and removing a background opens the tool", () => {
  const sub = localReply(k, "fr", "Faut-il un abonnement ?", false);
  assert.equal(sub?.kind, "faq");
  if (sub?.kind === "faq") assert.match(sub.hits[0].text, /crédits seuls/i);
  const start = localReply(k, "en", "How do I start?", false);
  assert.equal(start?.kind, "faq");
  const cut = localReply(k, "fr", "enlève le fond", true);
  assert.deepEqual(cut, { kind: "tool", tool: "ret-detourer" });
  const where = localReply(k, "fr", "Où est le montage ?", true);
  assert.equal(where?.kind, "faq");
  const plan = localReply(k, "fr", "Prépare trois prises avec ce personnage", true);
  assert.equal(plan?.kind, "plan");
});

test("credits are written the local way", () => {
  assert.equal(formatCr("fr", 12.5), "12,5");
  assert.equal(formatCr("en", 12.5), "12.5");
  assert.equal(formatCr("de", 36), "36");
});
