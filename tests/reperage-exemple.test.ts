import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { EXEMPLE_SF, EXEMPLE_SF_FILE } from "../src/lib/repere3d/exemple.ts";

const messages = (locale: string) => JSON.parse(readFileSync(`messages/${locale}.json`, "utf8")).rep3d.example;

test("the example result says where it comes from, and a real one is pinned to its file", () => {
  if (EXEMPLE_SF.kind === "studio") {
    const sha = createHash("sha256").update(readFileSync(EXEMPLE_SF_FILE)).digest("hex");
    assert.equal(sha, EXEMPLE_SF.sha256, "the example picture changed: record its new date, credits and hash");
    assert.match(EXEMPLE_SF.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(EXEMPLE_SF.credits > 0 && EXEMPLE_SF.modele.length > 0);
  } else {
    for (const locale of ["fr", "en", "de", "es"]) {
      const m = messages(locale);
      assert.match(m.note, /Comfy/);
      assert.match(m.cIllu, /Illustra|Ilustra/);
    }
  }
});

test("the illustration caption is never « your set » in any language", () => {
  for (const locale of ["fr", "en", "de", "es"]) {
    const m = messages(locale);
    assert.notEqual(m.cIllu, m.c);
    assert.match(m.noteReal, /\{date\}/);
    assert.match(m.noteReal, /\{credits\}/);
  }
});

test("the free capture script never presses the paid button", () => {
  const script = readFileSync("scripts/mesures/exemple-reperage.mjs", "utf8");
  assert.ok(!script.includes("data-rep3d-yes"));
  assert.ok(!script.includes("data-rep3d-create]\").click"));
});
