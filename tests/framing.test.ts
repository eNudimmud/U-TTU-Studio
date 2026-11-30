import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import {
  FRAMING_CARDS,
  FRAMING_FAMILIES,
  FRAMING_PRESERVE,
  framingImages,
  framingInstruction,
  searchFraming,
} from "../src/lib/sections/framing.ts";
import { STYLE_RECIPES, searchStyles } from "../src/lib/sections/styles.ts";

const LOCALES = ["en", "fr", "de", "es"] as const;
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const catalogs = Object.fromEntries(LOCALES.map(code => [code, JSON.parse(read(`messages/${code}.json`))])) as Record<(typeof LOCALES)[number], { framing: Record<string, unknown> & { def: Record<string, string>; family: Record<string, string> } }>;
/** Words of the reference scene. A copy prompt must work for any subject, so none of these may appear. */
const SCENE = /\b(woman|women|man|men|person|people|bag|cart|suitcases?|hall|arch|lake|mountains?|beams?|floor|floorboards|windows?|doorway|jacket|overalls|hand)\b/i;

test("framing has 47 cards in six families, unique ids", () => {
  assert.equal(FRAMING_CARDS.length, 47);
  assert.equal(new Set(FRAMING_CARDS.map(card => card.id)).size, 47);
  assert.deepEqual([...new Set(FRAMING_CARDS.map(card => card.family))].sort(), [...FRAMING_FAMILIES].sort());
  assert.equal(FRAMING_CARDS[0].family, "shot-size");
});

test("every term, alias, variant, family and definition is filled in all four languages", () => {
  for (const card of FRAMING_CARDS) {
    for (const code of LOCALES) {
      assert.ok(card.terms[code]?.trim(), `${card.id} term ${code}`);
      for (const alias of card.aliases) assert.ok(alias.terms[code]?.trim(), `${card.id}/${alias.id} ${code}`);
      for (const variant of card.variants) assert.ok(variant.label[code]?.trim(), `${card.id}/${variant.id} ${code}`);
      assert.ok(catalogs[code].framing.def[card.id]?.trim(), `def ${card.id} ${code}`);
      assert.ok(catalogs[code].framing.family[card.family]?.trim(), `family ${card.family} ${code}`);
    }
  }
  const keys = (code: (typeof LOCALES)[number]) => Object.keys(catalogs[code].framing).sort();
  for (const code of LOCALES) assert.deepEqual(keys(code), keys("en"), code);
  for (const code of LOCALES) for (const key of ["clipTag", "play", "pause"]) assert.match(String(catalogs[code].framing[key]), /\S/, `${code} ${key}`);
  for (const code of LOCALES) for (const key of ["play", "pause"]) assert.match(String(catalogs[code].framing[key]), /\{term\}/, `${code} ${key}`);
});

test("every image exists, and no image is orphaned", () => {
  const used = new Set<string>();
  for (const card of FRAMING_CARDS) {
    for (const src of framingImages(card)) {
      assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), src);
      used.add(src.split("/").pop()!);
    }
  }
  assert.deepEqual(readdirSync(new URL("../public/promptotheque/framing/", import.meta.url)).sort(), [...used].sort());
});

test("every card has an example; a camera move or a focus pull is a short muted loop, a framing a still", () => {
  const moving = FRAMING_CARDS.filter(card => card.image.kind === "clip").map(card => card.id).sort();
  assert.deepEqual(moving, [...FRAMING_CARDS.filter(card => card.family === "movement").map(card => card.id), "rack-focus"].sort());
  assert.equal(moving.length, 11);
  for (const card of FRAMING_CARDS) {
    if (card.image.kind !== "clip") continue;
    const { mp4, webm, poster } = card.image;
    assert.ok(mp4.endsWith(`/${card.id}.mp4`) && webm.endsWith(`/${card.id}.webm`) && poster.endsWith(`/${card.id}-poster.webp`), card.id);
    for (const src of [mp4, webm]) {
      const size = statSync(new URL(`../public${src}`, import.meta.url)).size;
      assert.ok(size > 20_000 && size < 1_100_000, `${src} ${size} bytes`);
    }
  }
  const part = read("src/components/framing/framing-parts.tsx");
  for (const attr of ["muted", "loop", "playsInline", 'preload="none"', "poster=", "IntersectionObserver", "prefers-reduced-motion", 'type="video/webm"', 'type="video/mp4"']) assert.ok(part.includes(attr), attr);
  const manifest = JSON.parse(read("docs/framing/motion-manifest.json")) as { clips: { card: string; attempts: { verdict: string }[] }[] };
  assert.deepEqual(manifest.clips.map(clip => clip.card).sort(), moving);
  for (const clip of manifest.clips) assert.equal(clip.attempts.filter(a => a.verdict === "kept").length, 1, clip.card);
});

test("copy prompts describe only the camera, never the reference scene", () => {
  const texts = FRAMING_CARDS.flatMap(card => [card.prompt, framingInstruction(card), ...card.variants.flatMap(variant => [variant.prompt, framingInstruction(card, variant)])]);
  assert.equal(texts.length, 2 * (47 + FRAMING_CARDS.reduce((n, card) => n + card.variants.length, 0)));
  for (const text of texts) assert.doesNotMatch(text, SCENE, text);
  for (const card of FRAMING_CARDS) assert.ok(framingInstruction(card).endsWith(FRAMING_PRESERVE));
  assert.match(FRAMING_PRESERVE, /Change only the camera/);
  for (const card of FRAMING_CARDS) for (const code of LOCALES) assert.doesNotMatch(catalogs.en.framing.def[card.id] + catalogs[code].framing.def[card.id], /\b(woman|cart|suitcase|lake)\b/i);
});

test("the hidden illustration prompts never ship in the bundle", () => {
  const source = read("src/lib/sections/framing.ts");
  assert.doesNotMatch(source, /illustration\s*:|\bwoman\b|\bsuitcases?\b|mustard|rust-red/i);
  assert.ok(existsSync(new URL("../docs/framing/framing-source.json", import.meta.url)));
});

test("framing stays its own category, never mixed into style lists or search", () => {
  const ids = new Set(FRAMING_CARDS.map(card => card.id));
  assert.equal(STYLE_RECIPES.filter(style => ids.has(style.id)).length, 0);
  for (const section of ["cinema", "anime"] as const) for (const query of ["close-up", "dolly", "plongée", ""]) {
    assert.equal(searchStyles(section, query).filter(style => ids.has(style.id)).length, 0);
  }
  assert.doesNotMatch(read("src/lib/sections/styles.ts") + read("src/lib/sections/styles-more.ts"), /sections\/framing|framing\.ts|FRAMING_/);
  assert.ok(FRAMING_CARDS.every(card => card.uses.every(use => use === "shoot" || use === "motion")));
});

test("search finds a card by its French, German or Spanish name or alias", () => {
  const first = (query: string) => searchFraming(query)[0]?.id;
  assert.equal(first("plan de situation"), "extreme-wide-shot");
  assert.equal(first("Reißschwenk"), "pan");
  assert.equal(first("barrido"), "pan");
  assert.equal(first("plano maestro") ?? first("Plano máster"), "wide-shot");
  assert.equal(first("plongee totale"), "overhead");
  assert.equal(first("Froschperspektive"), "worms-eye");
  assert.equal(first("tire-bouchon"), "corkscrew");
  assert.equal(first("point de fuite profond"), "leading-lines");
  assert.equal(first("flare anamorphique"), "anamorphic");
  assert.equal(first("zoom constant"), "push-in");
  assert.deepEqual(searchFraming("travelling", "movement").every(card => card.family === "movement"), true);
  assert.equal(searchFraming("", "lens-focus").length, FRAMING_CARDS.filter(card => card.family === "lens-focus").length);
  assert.equal(searchFraming("zzzz-nothing").length, 0);
});

test("the glossary opens on Framing · shots first; ?u only picks the skin, ?cat picks the tab", () => {
  const page = read("src/app/glossary/page.tsx");
  assert.match(page, /cat === "cinema" \|\| cat === "anime" \? cat : "framing"/);
  const filters = read("src/lib/sections/prompt-filters.ts");
  assert.match(filters, /GLOSSARY_CATEGORIES: readonly GlossaryCategory\[\] = \["framing", "cinema", "anime"\]/);
  const glossary = read("src/components/glossary/glossary-page.tsx");
  assert.match(glossary, /from "@\/lib\/sections\/prompt-filters"/);
  assert.match(glossary, /LibraryCategoryTabs/);
  assert.match(glossary, /data-universe=\{skin\}/);
  assert.doesNotMatch(glossary, /"Toutes"\s*\?|=== "Toutes" \? t/);
  const panel = read("src/components/sections/prompt-library.tsx");
  assert.match(panel, /from "@\/lib\/sections\/prompt-filters"/);
  assert.match(panel, /LibraryCategoryTabs/);
  assert.match(panel, /useState<GlossaryCategory>\("framing"\)/);
  assert.doesNotMatch(panel, /data-library-shelf="styles"/);
  assert.doesNotMatch(panel, /=== "Toutes" \? t/);
});
