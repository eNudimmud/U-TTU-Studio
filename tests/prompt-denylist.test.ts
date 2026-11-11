// Every prompt the Promptothèque shows, copies or sends to the bar must be reusable on any creation:
// camera words (Framing) or the style's own treatment (styles). A style keeps its whole signature —
// materials and surface rendering, skin quality, palette names (concrete grey, mustard yellow), avoid lists.
// What is banned is a scene: subjects and roles, places and settings, actions, the illustration props,
// and any sentence of the illustration prompts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { STYLE_PRESERVE, STYLE_RECIPES, styleInstruction } from "../src/lib/sections/styles.ts";
import { FRAMING_CARDS, FRAMING_PRESERVE, framingCameraLine, framingInstruction } from "../src/lib/sections/framing.ts";

const LOCALES = ["en", "fr", "de", "es"] as const;
type Code = (typeof LOCALES)[number];
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const catalogs = Object.fromEntries(LOCALES.map(code => [code, JSON.parse(read(`messages/${code}.json`))])) as Record<Code, {
  framing: { def: Record<string, string> };
  shell: Record<string, string>;
  barre?: { styleOn?: string; cameraOn?: string };
}>;

// Subjects and roles, places and settings, actions, clothing and props of the reference scenes, nature and weather, in four languages.
// Materials (metal, stone, wood, glass, leather…) and colour names are style, so they are not here.
// Framing words (face, eyes, head, ground, horizon, foreground, subject) are allowed: they are the camera's vocabulary.
// So are the trade terms built on scene-like words: bird's-eye view, lead room, headroom, bridge of the nose, plano de pareja.
const SCENE: Record<Code, string[]> = {
  en: ["woman", "women", "man", "men", "girl", "boy", "child", "children", "courier", "couple", "hall", "lake", "river", "sea", "ocean", "mountain", "mountains", "valley", "forest", "tree", "trees", "street", "city", "station", "harbour", "harbor", "port", "quay", "dock", "pier", "window", "windows", "door", "floor", "wall", "walls", "arch", "archway", "warehouse", "shed", "corridor", "jacket", "coat", "overalls", "dress", "hat", "boots", "suitcase", "suitcases", "luggage", "bag", "bags", "cart", "trolley", "kite", "car", "boat", "train", "sky", "cloud", "clouds", "rain", "snow", "fog", "smoke", "monster", "animal", "dog", "cat", "horse", "sword", "gun", "weapon", "urban", "interior", "exterior", "walking", "walks", "pushing", "pushes", "carrying", "courier's"],
  fr: ["femme", "femmes", "homme", "hommes", "fille", "garçon", "enfant", "enfants", "coursier", "coursière", "couple", "hall", "lac", "rivière", "mer", "océan", "montagne", "montagnes", "vallée", "forêt", "arbre", "arbres", "rue", "ville", "gare", "quai", "fenêtre", "fenêtres", "mur", "murs", "arche", "entrepôt", "couloir", "veste", "manteau", "salopette", "robe", "chapeau", "bottes", "valise", "valises", "bagage", "bagages", "sac", "sacs", "chariot", "cerf-volant", "voiture", "bateau", "train", "ciel", "nuage", "nuages", "pluie", "neige", "brouillard", "fumée", "monstre", "animal", "chien", "chat", "oiseau", "cheval", "épée", "arme", "urbain", "urbaine", "intérieur", "extérieur", "pousse", "portant"],
  de: ["frau", "frauen", "mann", "männer", "mädchen", "junge", "kind", "kinder", "kurier", "kurierin", "paar", "halle", "see", "fluss", "meer", "berg", "berge", "tal", "wald", "baum", "bäume", "straße", "stadt", "bahnhof", "hafen", "kai", "fenster", "tür", "wand", "lagerhalle", "flur", "jacke", "mantel", "latzhose", "kleid", "hut", "stiefel", "koffer", "gepäck", "tasche", "taschen", "karren", "drachen", "auto", "boot", "zug", "himmel", "wolke", "wolken", "regen", "schnee", "nebel", "rauch", "monster", "tier", "hund", "katze", "vogel", "pferd", "schwert", "waffe", "urban", "innenraum", "außen", "schiebt"],
  es: ["mujer", "mujeres", "hombre", "hombres", "niña", "niño", "niños", "mensajero", "mensajera", "vestíbulo", "lago", "río", "mar", "océano", "montaña", "montañas", "valle", "bosque", "árbol", "árboles", "calle", "ciudad", "estación", "puerto", "muelle", "ventana", "ventanas", "puerta", "pared", "paredes", "almacén", "pasillo", "chaqueta", "abrigo", "peto", "vestido", "sombrero", "botas", "maleta", "maletas", "equipaje", "bolsa", "bolso", "carrito", "cometa", "coche", "barco", "tren", "cielo", "nube", "nubes", "lluvia", "nieve", "niebla", "humo", "monstruo", "animal", "perro", "gato", "caballo", "espada", "arma", "urbano", "urbana", "interior", "exterior", "camina", "empuja"],
};

const fold = (text: string) => text.toLocaleLowerCase();
function hits(text: string, words: readonly string[]): string[] {
  const lower = fold(text);
  return words.filter(word => new RegExp(`(^|[^\\p{L}-])${word}(?=$|[^\\p{L}-])`, "u").test(lower));
}

test("every style prompt shown, copied or put in the bar describes the style, never a scene", () => {
  assert.equal(STYLE_RECIPES.length, 88);
  for (const style of STYLE_RECIPES) {
    // What the card shows (blurb), what Copy and « Use in the bar » send (styleInstruction), and the palette.
    const shown = `${style.treatment}\n${style.palette}\n${style.avoid}`;
    assert.deepEqual(hits(shown, SCENE.en), [], `${style.id}: ${shown}`);
    const copy = styleInstruction(style).replace(STYLE_PRESERVE, "");
    assert.deepEqual(hits(copy, SCENE.en), [], `${style.id} copy`);
  }
  // The preserve line names categories to keep, never a concrete scene.
  assert.deepEqual(hits(STYLE_PRESERVE, SCENE.en), []);
});

test("the style signature stays: palettes and avoid lists are the originals, treatments lose only scene cues", () => {
  const original = JSON.parse(read("docs/production/style-illustrations.json")) as Record<string, { illustrationTreatment: string; illustrationPalette: string; illustrationAvoid: string }>;
  let same = 0;
  for (const style of STYLE_RECIPES) {
    const o = original[style.id]!;
    assert.equal(style.palette, o.illustrationPalette, `${style.id} palette`);
    assert.equal(style.avoid, o.illustrationAvoid, `${style.id} avoid`);
    if (style.treatment === o.illustrationTreatment) same++;
    else assert.ok(read("docs/production/style-prompt-diff.md").includes(style.treatment.replace(/\|/g, "\\|")), `${style.id} change is listed in style-prompt-diff.md`);
  }
  assert.ok(same >= 60, `${same} treatments unchanged`);
});

test("every framing prompt is camera only, in every language shipped", () => {
  for (const card of FRAMING_CARDS) {
    const variants = card.variants ?? [];
    const english = [framingInstruction(card), framingCameraLine(card), ...variants.map(v => framingInstruction(card, v)), FRAMING_PRESERVE].join("\n");
    assert.deepEqual(hits(english, SCENE.en), [], card.id);
    for (const code of LOCALES) {
      const shipped = [card.terms[code], ...card.aliases.map(a => a.terms[code]), ...variants.map(v => v.label[code]), catalogs[code].framing.def[card.id]].join("\n");
      assert.deepEqual(hits(shipped, SCENE[code]), [], `${card.id} ${code}`);
    }
  }
});

test("the prompt-library copy around the prompts carries no scene words, in four languages", () => {
  for (const code of LOCALES) {
    const c = catalogs[code];
    const text = JSON.stringify([c.framing, Object.entries(c.shell).filter(([k]) => /^prompt|glossary|useInBar|libraryFull/.test(k)), c.barre?.styleOn, c.barre?.cameraOn]);
    // Strip the definitions already scanned per card.
    assert.deepEqual(hits(text.replace(/"def":\{[^}]*\}/, ""), SCENE[code]), [], code);
  }
});

// ---- The illustration prompts stay in docs/ and never reach the client ----
function illustrationTexts(): string[] {
  const styles = JSON.parse(read("docs/production/style-illustrations.json")) as Record<string, { setting: string; movement: string }>;
  const framing = JSON.parse(read("docs/framing/framing-source.json")) as { reference_scene?: unknown; entries: { illustration?: { prompt?: string }; variants?: { illustration?: { prompt?: string } }[] }[] };
  const out = [
    ...Object.values(styles).flatMap(s => [s.setting, s.movement]),
    ...framing.entries.flatMap(e => [e.illustration?.prompt, ...(e.variants ?? []).map(v => v.illustration?.prompt)]),
    ...(typeof framing.reference_scene === "string" ? [framing.reference_scene] : Object.values((framing.reference_scene ?? {}) as Record<string, unknown>).filter((v): v is string => typeof v === "string")),
  ].filter((t): t is string => typeof t === "string" && t.trim().length > 30);
  assert.ok(out.length > 100, "illustration sources found");
  // A 40-character slice from the middle is enough to catch a copy or a rewrap.
  const slices = out.map(t => t.length <= 40 ? t : t.slice(Math.floor(t.length / 2) - 20, Math.floor(t.length / 2) + 20));
  // The video prompts share camera wording with the copy prompts on purpose, so for them the slice
  // starts at a word of the reference scene: that is the part that must never reach the browser.
  const clips = JSON.parse(read("docs/framing/motion-manifest.json")) as { clips: { attempts: { prompt: string }[] }[] };
  for (const prompt of clips.clips.flatMap(c => c.attempts.map(a => a.prompt))) {
    for (const m of prompt.matchAll(/\b(woman|man|cart|arch|lake|boots|workbenches|windows)\b/g)) slices.push(prompt.slice(Math.max(0, m.index - 12), m.index + 28));
  }
  return slices;
}

function walk(dir: string, pick: (path: string) => boolean): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path, pick) : pick(path) ? [path] : [];
  });
}

test("no illustration prompt is in the app source, the messages or the public files", () => {
  const slices = illustrationTexts();
  const files = [...walk("src", p => /\.(tsx?|jsx?|json|css)$/.test(p)), ...walk("messages", p => p.endsWith(".json")), ...walk("public", p => /\.(json|txt|js|html|svg)$/.test(p))];
  assert.ok(files.length > 50);
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const slice of slices) assert.ok(!text.includes(slice), `${file} contains illustration text « ${slice} »`);
  }
  // The style recipes no longer carry the scene fields at all.
  assert.doesNotMatch(read("src/lib/sections/styles.ts") + read("src/lib/sections/styles-more.ts"), /\bsetting:|\bmovement:|buildStylePrompt|courier/);
});

test("the built client bundle carries no illustration prompt (when a build is present)", (t) => {
  const files = walk(".next/static", p => p.endsWith(".js"));
  if (!files.length) { t.skip("no .next build in this checkout"); return; }
  const slices = illustrationTexts();
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const slice of slices) assert.ok(!text.includes(slice), `${file} ships « ${slice} »`);
  }
});
