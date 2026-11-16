import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const LOCALES = ["en", "fr", "de", "es"] as const;
const read = (locale: string) => JSON.parse(readFileSync(`messages/${locale}.json`, "utf8")) as Record<string, unknown>;

function dig(root: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((node, key) => {
    if (!node || typeof node !== "object") return undefined;
    return (node as Record<string, unknown>)[key];
  }, root);
}

function keysOf(value: unknown, prefix = ""): string[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [prefix];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, item]) => keysOf(item, prefix ? `${prefix}.${key}` : key));
}

describe("studio 2027 chrome", () => {
  const catalogs = Object.fromEntries(LOCALES.map(locale => [locale, read(locale)]));

  it("fails when a locale is missing a key the others have", () => {
    const keys = keysOf(catalogs.en).sort();
    for (const locale of LOCALES) assert.deepEqual(keysOf(catalogs[locale]).sort(), keys, locale);
  });

  it("translates the shell, the picture shelf and the estimate line", () => {
    const need = [
      "chrome.story", "chrome.tools", "chrome.library", "chrome.guide", "chrome.menuAria",
      "clair.pictureTitle", "clair.pictureLead", "clair.ragdollLead", "clair.gamingLead", "clair.gamingPageLead",
      "outils.estimate",
    ];
    for (const locale of LOCALES) {
      for (const key of need) {
        const value = dig(catalogs[locale], key);
        assert.equal(typeof value, "string", `${locale} ${key}`);
        assert.notEqual(String(value).trim(), "", `${locale} ${key}`);
      }
    }
    const en = catalogs.en;
    assert.equal(dig(en, "chrome.story"), "Story");
    assert.equal(dig(en, "chrome.tools"), "Tools");
    assert.equal(dig(en, "chrome.library"), "Library");
    assert.equal(dig(en, "chrome.guide"), "Guide");
    assert.match(String(dig(en, "outils.estimate")), /credits estimated/);
    for (const locale of ["fr", "de", "es"] as const) {
      for (const key of ["chrome.story", "chrome.tools", "chrome.library", "clair.pictureTitle", "clair.pictureLead", "clair.gamingLead", "outils.estimate"]) {
        assert.notEqual(dig(catalogs[locale], key), dig(en, key), `${locale} ${key} is still English`);
      }
    }
    assert.equal(dig(catalogs.de, "chrome.guide"), "Anleitung");
    assert.equal(dig(catalogs.es, "chrome.guide"), "Guía");
    assert.equal(dig(catalogs.fr, "chrome.guide"), "Guide");
  });

  it("does not hard-code the new shell sentences in the studio components", () => {
    const files = [
      "src/components/app/studio-entry.tsx",
      "src/components/app/top-bar.tsx",
      "src/components/app/studio-nav.tsx",
      "src/components/app/atelier-page.tsx",
      "src/components/app/studio-app.tsx",
    ];
    const banned = /A picture on its own|Quick credits tools|Open the 3D tools|Tools for one result|What do you want to make\?/;
    for (const file of files) {
      const source = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      assert.doesNotMatch(source, banned, file);
    }
  });
});
