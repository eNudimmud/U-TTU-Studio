import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { formatCredits, setCreditLocale } from "../src/lib/credits.ts";
import { composeCreation, safeStudioReturn } from "../src/lib/creation/style-slot.ts";
import { DEFAULT_PROJECT_NAME, projectSlug } from "../src/lib/coffre/project.ts";
import { phrase } from "../src/lib/i18n/phrase.ts";
import { studioHome } from "../src/lib/sections/redirect.ts";

const catalogs = Object.fromEntries(["fr", "en", "de", "es"].map(code => [code, JSON.parse(readFileSync(`messages/${code}.json`, "utf8"))]));
const tr = (code: string) => (key: string, values: Record<string, string | number> = {}) => {
  const text = key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], catalogs[code]);
  assert.equal(typeof text, "string", `${code}: ${key}`);
  return (text as string).replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));
};

const HTTP_402 = "Comfy signale un solde insuffisant pour cette requête. Vérifie que le compte de rendu connecté est celui qui affiche tes crédits.";
const HTTP_402_BARE = "Comfy a refusé la requête (HTTP 402). La cause exacte n'a pas été transmise ; un manque de crédits n'est pas confirmé.";
const HTTP_402_TYPED = "Comfy a refusé la requête (HTTP 402, type : insufficient_funds). Ce n'est pas un solde insuffisant confirmé.";

describe("ergonomie pass", () => {
  it("groups credits with the active language, English by default", () => {
    setCreditLocale("en");
    assert.equal(formatCredits(8862), "8,862");
    assert.equal(formatCredits(1055000), "1,055,000");
    setCreditLocale("fr");
    assert.match(formatCredits(8862), /^8.862$/);
    assert.notEqual(formatCredits(8862), "8,862");
    setCreditLocale("en");
  });

  it("names a new project in English", () => {
    assert.equal(DEFAULT_PROJECT_NAME, "My film");
    assert.equal(projectSlug(DEFAULT_PROJECT_NAME), "my-film");
    assert.doesNotMatch(DEFAULT_PROJECT_NAME, /atelier/i);
  });

  it("says the 402 and the unread balance in English", () => {
    assert.match(phrase(tr("en"), HTTP_402), /too few credits/i);
    assert.match(phrase(tr("en"), HTTP_402_BARE), /not confirmed/i);
    assert.match(phrase(tr("en"), HTTP_402_TYPED), /insufficient_funds/);
    assert.match(phrase(tr("en"), "Solde illisible sur ce compte."), /Balance unreadable on this account/);
    assert.match(phrase(tr("en"), "Solde illisible."), /Balance unreadable/);
    assert.match(phrase(tr("en"), "La prise n’a pas abouti."), /did not finish/);
    assert.equal(phrase(tr("fr"), HTTP_402), HTTP_402);
  });

  it("adds a style beside the sentence and never replaces it", () => {
    const sentence = "A red paper kite over a quiet harbour";
    const style = "A late-generation VHS image. Preserve the existing subjects.";
    const composed = composeCreation(sentence, style);
    assert.match(composed, new RegExp(`^${sentence}\\n\\n`));
    assert.match(composed, /Preserve the existing subjects/);
    assert.equal(composeCreation(sentence, ""), sentence);
    assert.equal(composeCreation(sentence, sentence), sentence);
    assert.equal(composeCreation("  ", style), style);
  });

  it("returns from the library only to a studio page", () => {
    assert.equal(safeStudioReturn(null), "/studio");
    assert.equal(safeStudioReturn("/studio?u=anime#personnage"), "/studio?u=anime#personnage");
    assert.equal(safeStudioReturn(encodeURIComponent("/studio/legacy#montage")), "/studio/legacy#montage");
    assert.equal(safeStudioReturn("/mon-studio"), "/mon-studio");
    assert.equal(safeStudioReturn("https://evil.example/studio"), "/studio");
    assert.equal(safeStudioReturn("//evil.example/studio"), "/studio");
    assert.equal(safeStudioReturn("/glossary"), "/studio");
  });

  it("opens /anime and /look on the anime home, with one query string", () => {
    assert.equal(studioHome("anime", { source: "shared" }), "/studio?u=anime&source=shared");
    assert.equal(studioHome("anime", { u: "cinema", step: "personnage" }), "/studio?u=anime");
    assert.doesNotMatch(studioHome("anime", { source: "shared" }), /\?.*\?/);
  });
});
