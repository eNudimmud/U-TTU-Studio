import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  STYLE_RECIPES,
  searchStyles,
  styleInstruction,
} from "../src/lib/sections/styles.ts";
import { buildStylePrompt, styleIllustrations } from "../scripts/style-illustrations.ts";
const required = [
  "Neill Blomkamp",
  "Lana Wachowski",
  "Lilly Wachowski",
  "Steven Spielberg",
  "James Cameron",
  "Zack Snyder",
  "Sam Raimi",
  "Rob Zombie",
  "Quentin Tarantino",
  "Hideo Kojima",
  "Michel Gondry",
  "Michel Hazanavicius",
  "Stephen King",
  "Peter Jackson",
  "Martin Scorsese",
  "Orson Welles",
  "Sean Penn",
  "Christopher Nolan",
  "Manga",
  "Gekiga",
  "Afro Samurai",
  "Spider-Verse",
  "Arcane",
  "Studio Ghibli",
  "Hayao Miyazaki",
  "Shōjirō Nishimi",
  "Ankama Animation",
  "Label 619",
  "777Run",
  "DreamWorks",
  "The Wild Robot",
  "Ne Zha 2",
  "Makoto Shinkai",
  "Loving Vincent",
  "Yoh Yoshinari",
  "Hiroyuki Imaishi",
  "Hiromu Arakawa",
  "Akira Toriyama",
  "Hironobu Sakaguchi",
  "Yūji Horii",
  "Studio Gonzo",
  "Adult Swim",
  "Rick et Morty",
  "South Park",
  "Matt Groening",
  "Punk",
  "Analogic",
  "Caricature",
  "VHS",
  "Y2K",
  "Argentique",
  "Yutaka Nakamura",
  "REDLINE",
];
test("all requested reference names and media have a searchable original recipe", () => {
  const refs = new Set(STYLE_RECIPES.flatMap((s) => s.references));
  for (const name of required) assert.ok(refs.has(name), `Missing ${name}`);
  assert.equal(
    new Set(STYLE_RECIPES.map((s) => s.id)).size,
    STYLE_RECIPES.length,
  );
});
test("each recipe supplies distinct stage prompts, not artist-name commands", () => {
  for (const style of STYLE_RECIPES) {
    const prompts = (["cast", "set", "shoot", "motion"] as const).map((use) =>
      buildStylePrompt(style.id, use, "an original masked courier"),
    );
    assert.equal(new Set(prompts).size, 4);
    for (const p of prompts) {
      assert.ok(p.length > 150);
      assert.ok(!/in the style of/i.test(p));
    }
    assert.match(prompts[1], /No main character/);
    assert.match(prompts[3], /Preserve the source image/);
  }
});
test("titles and families are English labels", () => {
  const french = /[éèêëàâäùûüôöîïçœæ]/i;
  for (const style of STYLE_RECIPES) {
    assert.doesNotMatch(style.title, french, style.id);
    assert.doesNotMatch(style.family, french, `${style.id} ${style.family}`);
  }
});
const sceneLeak =
  /\b(\d+\s*mm|\d+mm|lens|lenses|cameras?|framings?|widescreen|anamorphic|close-ups?|close up|closeup|tracking|handheld|dutch|dolly|crane|tripod|eye-level|eye level|low angle|high angle|medium shots?|wide shots?|full-body|full body|three-quarter|vanishing point|depth of field|tilt-shift|telephoto|push-in|push in|viewpoints?|zooms?|soft focus)\b/i;
const weatherLeak =
  /\b(rains?|raining|snow|storms?|stormy|fogs?|foggy|dawn|dusk|noon|midday|midnight|nights?|mornings?|evenings?|sunset|sunrise|overcast|golden hour|weathers?)\b/i;
const placeLeak =
  /\b(streets?|alleys?|corridors?|diners?|motels?|kitchens?|offices?|harbou?rs?|ports?|stations?|deserts?|forests?|villages?|towns?|rooms?|bridges?|workshops?|apartments?|trams?|caf[eé]s?|platforms?|courtyards?|terraces?|valleys?|fields?|roads?|highways?|basements?|garages?|shops?|rooftops?|roofs?|cities|city|skylines?|canals?|wheat|hotels?|horizons?|buildings?)\b/i;
const shotLeak = /\b(shots?|angles?|frames?|framed|framings?)\b/i;
const peopleLeak =
  /\b(figures?|persons?|people|characters?|couriers?|children|child|protagonists?)\b/i;

test("every copyable prompt is style only and covers the whole catalogue", () => {
  assert.equal(STYLE_RECIPES.length, 90);
  const bodies = new Set<string>();
  const bannedScene = [
    "courier wearing a patched work jacket",
    "sealed metal case",
    "cinematic wide shot",
    "Character study of",
    "Environment study of",
    "No main character",
    "Three-quarter full-body",
  ];
  for (const style of STYLE_RECIPES) {
    const copy = styleInstruction(style);
    bodies.add(style.treatment);
    assert.ok(style.treatment.length > 80, style.id);
    assert.ok(copy.length > 150, style.id);
    const scene = styleIllustrations()[style.id]!;
    assert.ok(!copy.includes(scene.setting), `${style.id} setting`);
    assert.ok(!copy.includes(scene.movement), `${style.id} movement`);
    for (const bit of bannedScene) assert.ok(!copy.includes(bit), `${style.id} ${bit}`);
    assert.match(copy, /Preserve the existing subjects, identities, setting, action and objects/);
    assert.ok(copy.includes(`Palette: ${style.palette}.`), style.id);
    assert.ok(copy.includes(`Avoid: ${style.avoid}.`), style.id);
    assert.doesNotMatch(copy, /in the style of/i, style.id);
    for (const [name, pattern] of [
      ["camera", sceneLeak],
      ["weather", weatherLeak],
      ["place", placeLeak],
      ["shot", shotLeak],
      ["people", peopleLeak],
    ] as const) {
      const hit = `${style.title}\n${style.treatment}\n${style.avoid}`.match(pattern);
      assert.equal(hit, null, `${style.id} ${name} ${hit?.[0] ?? ""}`);
    }
    assert.ok(!copy.startsWith(scene.setting), style.id);
  }
  assert.equal(bodies.size, STYLE_RECIPES.length);
  const glossary = readFileSync("src/components/glossary/glossary-page.tsx", "utf8");
  const library = readFileSync("src/components/sections/prompt-library.tsx", "utf8");
  assert.match(glossary, /styleInstruction\(style\)/);
  assert.match(library, /styleInstruction\(selected\)/);
  assert.doesNotMatch(glossary, /buildStylePrompt/);
  assert.doesNotMatch(library, /buildStylePrompt/);
});
test("accent-insensitive search and section boundaries work", () => {
  assert.equal(searchStyles("anime", "gekiga")[0].id, "gekiga");
  assert.equal(searchStyles("anime", "Yūji Horii")[0].id, "horii-storybook");
  assert.equal(searchStyles("cinema", "nolan")[0].id, "architectural-tension");
  assert.equal(searchStyles("cinema", "Arcane").length, 0);
  assert.ok(searchStyles("anime", "777run").length > 0);
});
