import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { outilsPublics } from "../src/lib/outils/catalogue.ts";
import { gpuQueueEnabled } from "../src/lib/gpu-queue.ts";
import { NOMBRE_CARTES_CREDITS, NOMBRE_CARTES_OPEN_WEIGHTS, NOMBRE_OUTILS, NOMBRE_OUTILS_CREDITS, NOMBRE_OUTILS_OPEN_WEIGHTS, NOMBRE_OUTILS_TOUS, OUTILS_HORS_CATALOGUE } from "../src/lib/outils/nombre.ts";
import { tasksFor } from "../src/lib/outils/tasks.ts";
import { DEFAULT_PREFS, filtreOutils } from "../src/lib/studio-prefs.ts";
test("the landing count is the Tools cards of this build, the same on a second read", () => {
  const first = outilsPublics(filtreOutils(DEFAULT_PREFS)).map(tool => tool.id);
  const second = outilsPublics(filtreOutils({ openWeightsOnly: true, nanoBanana: true })).map(tool => tool.id);
  assert.deepEqual(second, first);
  assert.equal(tasksFor(filtreOutils(DEFAULT_PREFS)).length, NOMBRE_OUTILS);
  assert.equal(tasksFor({ creditsOnly: true }).length, NOMBRE_CARTES_CREDITS);
  assert.equal(tasksFor({ openWeightsOnly: true }).length, NOMBRE_CARTES_OPEN_WEIGHTS);
});

test("the catalogue entry counts match the catalogue", () => {
  assert.equal(NOMBRE_OUTILS_TOUS, outilsPublics({}).length + OUTILS_HORS_CATALOGUE);
  assert.equal(NOMBRE_OUTILS_OPEN_WEIGHTS, outilsPublics({ openWeightsOnly: true }).length + OUTILS_HORS_CATALOGUE);
  assert.equal(NOMBRE_OUTILS_CREDITS, outilsPublics({ creditsOnly: true }).length + OUTILS_HORS_CATALOGUE);
  assert.equal(NOMBRE_OUTILS, gpuQueueEnabled() ? NOMBRE_CARTES_OPEN_WEIGHTS : NOMBRE_CARTES_CREDITS);
  assert.ok(NOMBRE_OUTILS_CREDITS < NOMBRE_OUTILS_TOUS);
});

test("the README describes the current studio instead of advertising retired tools", () => {
  const readme = readFileSync("README.md", "utf8");
  assert.match(readme, /CINÉMA · ANIME · 3D/);
  assert.doesNotMatch(readme, /\d+ tools/);
});

test("no message hard-codes the tool count: every language reads {n}", () => {
  for (const lang of ["fr", "en", "de", "es"]) {
    const m = JSON.parse(readFileSync(new URL(`../messages/${lang}.json`, import.meta.url), "utf8"));
    for (const text of [m.meta.description, m.accueil.sub2, m.accueil.also.library.name]) {
      assert.match(text, /\{n\}/, `${lang}: ${text}`);
      assert.doesNotMatch(text, /\b4\d\b/, `${lang}: ${text}`);
    }
  }
});

test("the partner switch never puts partner tools on the home, even with the build flag off", async () => {
  const { DEFAULT_PREFS, prefsSession } = await import("../src/lib/studio-prefs.ts");
  const { FAMILLES } = await import("../src/lib/outils/catalogue.ts");
  const famille = (f: string, filtre: object) => outilsPublics(filtre).filter(t => t.famille === f).length;
  const firstPaint = prefsSession(DEFAULT_PREFS, false).outilsFiltre;
  for (const partenaires of [false, true]) {
    const after = prefsSession({ ...DEFAULT_PREFS, partenaires }, false);
    assert.equal(outilsPublics(after.outilsFiltre).length + OUTILS_HORS_CATALOGUE, NOMBRE_OUTILS_CREDITS, `partenaires ${partenaires}`);
    for (const f of FAMILLES) assert.equal(famille(f, after.outilsFiltre), famille(f, firstPaint), f);
  }
  // Generation stays open weights unless partner models are on…
  assert.equal(prefsSession(DEFAULT_PREFS, false).prefs.openWeightsOnly, true);
  assert.equal(prefsSession({ ...DEFAULT_PREFS, partenaires: true }, false).prefs.openWeightsOnly, false);
  const strict = prefsSession({ ...DEFAULT_PREFS, openWeightsOnly: true }, false).outilsFiltre;
  assert.equal(outilsPublics(strict).length + OUTILS_HORS_CATALOGUE, NOMBRE_OUTILS_CREDITS);
});

test("open-weights mode: one count from the first paint on, whatever the stored switches say", async () => {
  const { DEFAULT_PREFS, prefsSession } = await import("../src/lib/studio-prefs.ts");
  for (const stored of [DEFAULT_PREFS, { ...DEFAULT_PREFS, partenaires: true }, { ...DEFAULT_PREFS, partenaires: true, nanoBanana: true }, { ...DEFAULT_PREFS, openWeightsOnly: true }]) {
    const { prefs, outilsFiltre } = prefsSession(stored, true);
    assert.equal(outilsPublics(outilsFiltre).length + OUTILS_HORS_CATALOGUE, NOMBRE_OUTILS_CREDITS, JSON.stringify(stored));
    assert.equal(prefs.openWeightsOnly, true);
    assert.equal(prefs.partenaires, false);
    assert.equal(prefs.nanoBanana, false);
  }
});
