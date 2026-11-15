import { test } from "node:test";
import assert from "node:assert/strict";
import { knowledge } from "../scripts/agent-knowledge.mjs";
import { REGISTRE, gesteOuvert } from "../src/lib/workflows/registre.ts";
import { creditQuote } from "../src/lib/router/catalog.ts";
import { NOMBRE_OUTILS_CREDITS, OUTILS_HORS_CATALOGUE } from "../src/lib/outils/nombre.ts";
import { UTTU_LOCALES, type Knowledge } from "../src/lib/agent/uttu.ts";

const SHA = "0123456789abcdef0123456789abcdef01234567";

test("the knowledge pack is deterministic for one commit", () => {
  assert.equal(JSON.stringify(knowledge(SHA, false)), JSON.stringify(knowledge(SHA, false)));
});

test("the knowledge pack carries the commit and stays small", () => {
  const k = knowledge(SHA, false) as Knowledge;
  assert.equal(k.schema, 1);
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
  assert.deepEqual(k.tabs.map(t => t.id), ["cast", "decor", "prise", "montage", "outils", "projets"]);
  assert.ok(k.docs.length >= 3);
});

test("only open gestures are described, with the registry prices", () => {
  const k = knowledge(SHA, false) as Knowledge;
  for (const g of k.gestures) {
    const source = REGISTRE.find(r => r.id === g.id);
    assert.ok(source, g.id);
    assert.ok(gesteOuvert(source!), `${g.id} is open`);
    const routed = creditQuote(g.id);
    if (routed) assert.deepEqual(g.cost, [routed.credits, routed.high]);
    else if (g.cost) assert.deepEqual(g.cost, [source!.credits, source!.high]);
  }
});

test("the credits catalogue quotes Router prices and the universe exception", () => {
  const k = knowledge(SHA, true) as Knowledge;
  assert.equal(k.tools.filter(tool => tool.public).length + OUTILS_HORS_CATALOGUE, NOMBRE_OUTILS_CREDITS);
  const klein = k.tools.find(tool => tool.id === "img-klein");
  assert.deepEqual(klein?.cost, [1.5, 1.5]);
  assert.equal(klein?.variantes.includes("img-luma"), false);
  assert.equal(k.tools.some(tool => tool.public && tool.id === "img-gpt"), false);
  for (const locale of UTTU_LOCALES) {
    const answer = k.locales[locale].faq.find(item => item.id === "subscription")?.a ?? "";
    assert.match(answer, /ANIME/);
    assert.doesNotMatch(answer, /from Standard|à partir de Standard|ab Standard|desde Standard/);
  }
  assert.equal(k.tools.some(tool => tool.public && tool.id === "vid-genjutsu"), false);
});

test("the pack names no third-party render service", () => {
  const raw = JSON.stringify(knowledge(SHA, false));
  assert.doesNotMatch(raw, /\bfal\.ai\b|\bfal\.run\b/i);
});
