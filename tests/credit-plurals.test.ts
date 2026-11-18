import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createTranslator } from "use-intl/core";
import { creditIsSingular, withCreditCounts } from "../src/lib/credits.ts";

const creditCount = (shown: string | number) => withCreditCounts({ x: shown }, "x").xCount;

// « crédit(s) » agrees with the figure shown, with the one rule the formatters use
// (creditIsSingular, i.e. Intl.PluralRules): French below 2, English, German and Spanish for exactly 1.
const LOCALES = ["en", "fr", "de", "es"] as const;
type Locale = (typeof LOCALES)[number];
const catalogs = Object.fromEntries(LOCALES.map(l => [l, JSON.parse(readFileSync(`messages/${l}.json`, "utf8"))])) as Record<Locale, Record<string, unknown>>;
const WORD: Record<Locale, { one: RegExp; other: RegExp }> = {
  en: { one: /\bcredit\b/, other: /\bcredits\b/ },
  fr: { one: /\bcrédit\b/, other: /\bcrédits\b/ },
  de: { one: /\bCredit\b/, other: /\bCredits\b/ },
  es: { one: /\bcrédito\b/, other: /\bcréditos\b/ },
};
// A figure as each language prints it, singular then plural for that language.
const SHOWN: Record<Locale, [string, string]> = { en: ["1", "1.5"], fr: ["1,5", "2"], de: ["1", "1,5"], es: ["1", "1,5"] };

const strings = (node: unknown, path = ""): [string, string][] => typeof node === "string" ? [[path, node]]
  : node && typeof node === "object" ? Object.entries(node).flatMap(([k, v]) => strings(v, path ? `${path}.${k}` : k)) : [];
const counted = (text: string) => [...text.matchAll(/\{(\w+)Count, plural/g)].map(m => m[1]);

test("the count reads the figure as shown, in every studio format", () => {
  for (const [shown, value] of [["1,5", 1.5], ["1.5", 1.5], ["2", 2], ["1’234", 1234], ["1 234,5", 1234.5], ["2.345", 2345], ["1,234.5", 1234.5], ["−3", -3], ["0,27", 0.27], [4, 4]] as const) {
    assert.equal(creditCount(shown), value, String(shown));
  }
  assert.deepEqual(withCreditCounts({ n: "1,5", high: "3" }, "high"), { n: "1,5", high: "3", highCount: 3 });
});

test("no message prints a figure with a fixed « credits »: the word always follows the figure's plural", () => {
  const fixed = /\{\w+\}\s?(crédits?|credits?|Credits?|créditos?)(?![\wé])/;
  for (const l of LOCALES) {
    // Messages already written as a plural (outer `{n, plural, …}` or `{xCount, plural, …}`) agree by construction.
    const bad = strings(catalogs[l]).filter(([, text]) => !/, plural,/.test(text) && fixed.test(text));
    assert.deepEqual(bad, [], l);
  }
});

test("every counted message reads singular and plural as creditIsSingular says, in four languages", () => {
  const keys = strings(catalogs.en).filter(([, text]) => counted(text).length).map(([key]) => key);
  assert.ok(keys.length >= 30, String(keys.length));
  for (const l of LOCALES) {
    const t = createTranslator({ locale: l, messages: catalogs[l] as never }) as unknown as (key: string, values: Record<string, string | number>) => string;
    const [one, other] = SHOWN[l];
    assert.equal(creditIsSingular(creditCount(one), l), true, `${l} ${one}`);
    assert.equal(creditIsSingular(creditCount(other), l), false, `${l} ${other}`);
    for (const key of keys) {
      const text = key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], catalogs[l]) as string;
      const figures = [...new Set([...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]))];
      assert.deepEqual(counted(text).sort(), counted(key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], catalogs.en) as string).sort(), `${l} ${key}: same counted figures as English`);
      const render = (shown: string) => t(key, withCreditCounts(Object.fromEntries(figures.map(f => [f, shown])), ...counted(text)));
      assert.doesNotMatch(render(one), WORD[l].other, `${l} ${key} singular: ${render(one)}`);
      assert.match(render(one), WORD[l].one, `${l} ${key}`);
      assert.doesNotMatch(render(other), WORD[l].one, `${l} ${key} plural: ${render(other)}`);
      assert.match(render(other), WORD[l].other, `${l} ${key}`);
    }
  }
});

test("every caller of a counted message passes its counts", () => {
  const keys = strings(catalogs.en).filter(([, text]) => counted(text).length).map(([key]) => key);
  const files = (dir: string): string[] => readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.tsx?$/.test(name) ? [path] : [];
  });
  const source = files("src").map(path => readFileSync(path, "utf8")).join("\n");
  for (const key of keys) {
    const leaf = key.split(".").slice(-1)[0];
    const calls = [...source.matchAll(new RegExp(`t\\((?:"${key.replace(/\./g, "\\.")}"|\`${key.split(".").slice(0, -1).join("\\.")}\\.\\$\\{[^}]+\\}\`|[^()]*"${key.replace(/\./g, "\\.")}"[^()]*)\\s*,\\s*(\\w+)`, "g"))];
    assert.ok(calls.length > 0 || leaf === "standard" || leaf === "pro", `${key} has no caller`);
    for (const call of calls) assert.equal(call[1], "withCreditCounts", `${key}: ${call[0]}`);
  }
});
