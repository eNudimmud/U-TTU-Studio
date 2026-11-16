import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { outilEtat, outilPartenaire, outilsPublics } from "../src/lib/outils/catalogue.ts";
import { outilQuote } from "../src/lib/outils/graphs.ts";
import { gpuQueueEnabled } from "../src/lib/gpu-queue.ts";
import { NOMBRE_EMPLOIS_IMPORTES, NOMBRE_MONTAGE_LOCAL, NOMBRE_OUTILS, NOMBRE_OUTILS_CREDITS, NOMBRE_OUTILS_OPEN_WEIGHTS, NOMBRE_OUTILS_TOUS, OUTILS_HORS_CATALOGUE } from "../src/lib/outils/nombre.ts";
import { sectionTools } from "../src/lib/sections/tools.ts";
import type { Step } from "../src/lib/sections/registry.ts";

const STEPS: Step[] = ["cast", "set", "shoot", "edit", "finish"];

test("each step lists only its ready open-weight tools, with a registry quote", () => {
  assert.equal(sectionTools("cast").length, 0);
  const seen = new Set<string>();
  assert.equal(sectionTools("finish", true).length, 0);
  assert.deepEqual(sectionTools("cast", true).map(row => row.tool.id), ["ret-angles-perso", "ret-eclairer-ouvert", "ret-detourer", "3d-ouvert"]);
  for (const step of STEPS) {
    for (const { tool } of sectionTools(step, true)) {
      seen.add(tool.id);
      assert.equal(outilPartenaire(tool), false, tool.id);
      assert.equal(outilEtat(tool, { openWeightsOnly: true }).kind, "pret", tool.id);
      const quote = outilQuote(tool, { seconds: 5, mesh: "objet" });
      assert.ok(quote && Number.isFinite(quote.credits) && quote.credits > 0, tool.id);
    }
  }
  assert.ok(!seen.has("vid-kling"));
  assert.ok(seen.size >= 20);
});

test("the home catalogue stays on open weights when the build flag is off", async () => {
  const { DEFAULT_PREFS, filtreOutils, prefsSession } = await import("../src/lib/studio-prefs.ts");
  assert.deepEqual(filtreOutils(DEFAULT_PREFS, false), { creditsOnly: true, nanoBanana: false });
  const listed = outilsPublics(prefsSession({ ...DEFAULT_PREFS, partenaires: true }, false).outilsFiltre);
  assert.equal(listed.length + OUTILS_HORS_CATALOGUE, NOMBRE_OUTILS_CREDITS);
  assert.equal(NOMBRE_OUTILS, (gpuQueueEnabled() ? NOMBRE_OUTILS_OPEN_WEIGHTS : NOMBRE_OUTILS_CREDITS + NOMBRE_EMPLOIS_IMPORTES) + NOMBRE_MONTAGE_LOCAL);
  assert.ok(listed.some(tool => outilPartenaire(tool)));
  assert.ok(listed.some(tool => tool.id === "img-klein"));
  assert.ok(NOMBRE_OUTILS_OPEN_WEIGHTS > 0);
  assert.ok(NOMBRE_OUTILS_TOUS > NOMBRE_OUTILS_CREDITS);
});

test("the step list reads its names and prices from the catalogues", () => {
  const source = readFileSync(new URL("../src/components/app/step-tools.tsx", import.meta.url), "utf8");
  assert.match(source, /sectionTools\(step\)/);
  assert.match(source, /gestes\.more/);
  assert.match(source, /outilQuote\(/);
  assert.match(source, /outils\.estimate/);
  assert.doesNotMatch(source, /AAA|triple A/i);
  const en = JSON.parse(readFileSync(new URL("../messages/en.json", import.meta.url), "utf8"));
  for (const step of STEPS) {
    for (const { tool } of sectionTools(step, true)) assert.equal(typeof en.outils.t[tool.id].title, "string", tool.id);
  }
});
