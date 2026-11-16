import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ALL_FAMILIES,
  GLOSSARY_CATEGORIES,
  GLOSSARY_CATEGORY_LABEL,
  libraryFamilies,
  librarySearch,
  styleSectionOf,
} from "../src/lib/sections/prompt-filters.ts";
import { STYLE_RECIPES } from "../src/lib/sections/styles.ts";
import { FRAMING_CARDS } from "../src/lib/sections/framing.ts";

const catalog = (locale: string) => JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), "utf8")) as Record<string, Record<string, string>>;

test("the three prompt-library filters are Framing, Cinema and Anime", () => {
  assert.deepEqual([...GLOSSARY_CATEGORIES], ["framing", "cinema", "anime"]);
  assert.equal(styleSectionOf("framing"), "cinema");
  assert.equal(styleSectionOf("cinema"), "cinema");
  assert.equal(styleSectionOf("anime"), "anime");
});

test("each filter label exists in English, French, German and Spanish", () => {
  for (const locale of ["en", "fr", "de", "es"] as const) {
    const messages = catalog(locale);
    for (const category of GLOSSARY_CATEGORIES) {
      const key = GLOSSARY_CATEGORY_LABEL[category];
      const [root, name] = key.split(".");
      const value = messages[root]?.[name];
      assert.equal(typeof value, "string", `${locale} ${key}`);
      assert.ok(value.trim().length > 0, `${locale} ${key}`);
    }
  }
  assert.equal(catalog("en").framing.tab, "Framing · shots");
  assert.equal(catalog("en").shell.cinema, "Cinema");
  assert.equal(catalog("en").shell.anime, "Anime");
});

test("Cinema and Anime searches stay in their own section, independent of a studio universe", () => {
  const cinema = librarySearch("cinema", "", ALL_FAMILIES).styles;
  const anime = librarySearch("anime", "", ALL_FAMILIES).styles;
  assert.equal(cinema.length, STYLE_RECIPES.filter(style => style.section === "cinema").length);
  assert.equal(anime.length, STYLE_RECIPES.filter(style => style.section === "anime").length);
  assert.ok(cinema.every(style => style.section === "cinema"));
  assert.ok(anime.every(style => style.section === "anime"));
  assert.equal(librarySearch("framing", "", ALL_FAMILIES).shots.length, FRAMING_CARDS.length);
  assert.deepEqual(librarySearch("framing", "", ALL_FAMILIES).styles, []);
});

test("family remains a sub-filter of the selected tab", () => {
  const cinemaFamilies = libraryFamilies("cinema").filter(name => name !== ALL_FAMILIES);
  const animeFamilies = libraryFamilies("anime").filter(name => name !== ALL_FAMILIES);
  const framingFamilies = libraryFamilies("framing");
  assert.ok(cinemaFamilies.includes("Science fiction"));
  assert.ok(animeFamilies.includes("Ink"));
  assert.deepEqual(framingFamilies[0], ALL_FAMILIES);
  assert.ok(framingFamilies.includes("shot-size"));
  const ink = librarySearch("anime", "", "Ink").styles;
  assert.ok(ink.length > 0);
  assert.ok(ink.every(style => style.section === "anime" && style.family === "Ink"));
});

test("the shared tabs keep an inverted pill on the active filter, including hover", () => {
  const css = readFileSync(new URL("../src/components/sections/library-category-tabs.css", import.meta.url), "utf8");
  const tabs = readFileSync(new URL("../src/components/sections/library-category-tabs.tsx", import.meta.url), "utf8");
  assert.match(tabs, /library-category-tabs\.css/);
  assert.match(tabs, /"library-category-tabs"/);
  assert.match(css, /button\[aria-pressed="true"\]:hover:not\(:disabled\)/);
  assert.match(css, /background:\s*var\(--ps-ink, var\(--fg\)\)/);
  assert.match(css, /color:\s*var\(--ps-bg, var\(--bg\)\)/);
  const glossary = readFileSync(new URL("../src/components/glossary/glossary.css", import.meta.url), "utf8");
  assert.doesNotMatch(glossary, /\.g-universe button\[aria-pressed="true"\][^}]*background:\s*var\(--surface-2\)/);
});
