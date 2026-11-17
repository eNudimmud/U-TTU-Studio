import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { createTranslator } from "use-intl/core";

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

  it("writes the estimate line in the singular where each language does: French below 2, the others for exactly 1", () => {
    const line = (locale: (typeof LOCALES)[number], n: number) => (createTranslator({ locale, messages: catalogs[locale] as never }) as unknown as (key: string, values: Record<string, number | string>) => string)("outils.estimate", { n, credits: String(n) });
    assert.deepEqual([1, 1.5, 2].map(n => line("fr", n)), ["≈ 1 crédit estimé", "≈ 1.5 crédit estimé", "≈ 2 crédits estimés"]);
    assert.deepEqual([1, 1.5].map(n => line("en", n)), ["≈ 1 credit estimated", "≈ 1.5 credits estimated"]);
    assert.deepEqual([1, 1.5].map(n => line("de", n)), ["≈ 1 Credit geschätzt", "≈ 1.5 Credits geschätzt"]);
    assert.deepEqual([1, 1.5].map(n => line("es", n)), ["≈ 1 crédito estimado", "≈ 1.5 créditos estimados"]);
  });

  it("every credit line with a figure follows the same plural rule (no hand-written « 1 » case)", () => {
    const keys = ["create.castButton", "create.decorButton", "p0.quote.estimated", "rep3d.quote", "rep3d.ask.line", "outils.cost", "uttu.comfy.invite", "uttu.comfy.gateBody", "uttu.comfy.spent", "uttu.comfy.spentMax"];
    const one = { en: /\b1([.,]5)? credit\b/, fr: /\b1([.,]5)? crédit\b/, de: /\b1([.,]5)? Credit\b/, es: /\b1([.,]5)? crédito\b/ } as const;
    for (const locale of LOCALES) {
      const t = createTranslator({ locale, messages: catalogs[locale] as never }) as unknown as (key: string, values: Record<string, number | string>) => string;
      for (const key of keys) {
        assert.doesNotMatch(String(dig(catalogs[locale], key)), /select, 1 /, `${locale} ${key}`);
        const line = (n: number) => t(key, { n, amount: n, low: n, credits: n, cost: n, high: n });
        assert.match(line(1), one[locale], `${locale} ${key} 1`);
        assert.doesNotMatch(line(2), one[locale], `${locale} ${key} 2`);
        if (locale === "fr") assert.match(line(1.5), one.fr, `fr ${key} 1,5`);
        else assert.doesNotMatch(line(1.5), one[locale], `${locale} ${key} 1.5`);
      }
    }
    const fr = createTranslator({ locale: "fr", messages: catalogs.fr as never }) as unknown as (key: string, values: Record<string, number>) => string;
    assert.equal(fr("create.castButton", { amount: 1.5 }), "Créer le personnage · ≈ 1,5 crédit estimé");
    assert.equal(fr("rep3d.ask.line", { credits: 1, high: 2.5 }), "≈ 1 crédit estimé, 2,5 crédits au plus. Environ 20 secondes.");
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
