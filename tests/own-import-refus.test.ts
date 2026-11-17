import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pendingRefusal } from "../src/lib/render/recovery.ts";

const LOCALES = ["fr", "en", "de", "es"] as const;
const messages = Object.fromEntries(LOCALES.map(l => [l, JSON.parse(readFileSync(`messages/${l}.json`, "utf8"))]));
const KEYS = ["personnage", "decor", "model", "title", "lead", "personnageLabel", "decorLabel", "save", "saved", "later", "open"];

test("the import cards speak EN, FR, DE and ES, with no AAA, no fal and no StoryWeave", () => {
  for (const locale of LOCALES) {
    const own = messages[locale].ownImport;
    for (const key of KEYS) assert.ok(typeof own?.[key] === "string" && own[key].trim(), `${locale}.ownImport.${key}`);
    const text = JSON.stringify(own);
    assert.doesNotMatch(text, /AAA|\bfal\b|storyweave|storyboard|\bMira\b/i, locale);
    assert.match(own.lead, /\{name\}/); assert.match(own.saved, /\{name\}/);
  }
});

test("the import card lives on Characters and Places only, and never links to StoryWeave", () => {
  const card = readFileSync("src/components/app/own-import.tsx", "utf8");
  assert.doesNotMatch(card.replace(/^\s*\/\/.*$/gm, ""), /storyboard|storyweave/i);
  assert.match(card, /importAssets\(files, kind\)/, "same storage as the CAST / DÉCOR import");
  assert.match(card, /\/mon-studio\?type=\$\{LIBRARY\[kind\]\}/);
  const entry = readFileSync("src/components/app/studio-entry.tsx", "utf8");
  assert.match(entry, /shelf === "cast" \? "personnage" : shelf === "set" \? "decor" : null/);
});

test("F3: the refusal names what the cloud is doing, and every tool gets that sentence, not the generic one", () => {
  assert.match(pendingRefusal("render", "Léa"), /^Un rendu est encore en cours dans le cloud : Léa\./);
  assert.match(pendingRefusal("queue", "Léa"), /encore en cours/);
  assert.match(pendingRefusal("done", "Léa"), /^Le rendu précédent est terminé : Léa\./);
  assert.match(pendingRefusal(null, ""), /attend encore sa récupération/);
  const session = readFileSync("src/components/app/studio-session.tsx", "utf8");
  // Tools, Shots, Montage, Finish and the 3D tools all pass `blocked`, which carries the sentence.
  for (const run of ["runOutil", "runSuite", "finaliseMontage", "runVideoGeste", "runMeshGeste"]) {
    assert.match(session, new RegExp(`${run}: input => (tracked\\([^\\n]*?)?paid\\(\\(\\) => ${run}\\(input\\), blocked\\)`), run);
  }
  assert.doesNotMatch(session, /paid\(\(\) => \w+\(input\), \{ ok: false, message: t\("recovery\.blocked"\)/);
  for (const locale of LOCALES) {
    const safe = messages[locale].runtimeSafe;
    assert.ok(safe.pendingRunning.includes("{name}") && safe.pendingDone.includes("{name}"), locale);
  }
});
