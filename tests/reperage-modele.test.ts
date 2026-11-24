import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { CADRE_DEFAULT_MODEL, CADRE_MODELS, CADRE_NANO_MODEL, cadreQuote, cadreShownCredits } from "../src/lib/creation/decor-cadre.ts";
import { formatCredits } from "../src/lib/credits.ts";
import { creditQuote } from "../src/lib/router/catalog.ts";

describe("Repérer un lieu — modèle du décor", () => {
  it("defaults to Nano Banana 2.1 and no longer offers Stability Structure", () => {
    assert.equal(CADRE_DEFAULT_MODEL, "img-nano");
    assert.deepEqual([...CADRE_MODELS], ["img-nano"]);
    assert.equal(cadreQuote(0)?.model, CADRE_NANO_MODEL);
    assert.equal(CADRE_MODELS.includes("dec-structure" as "img-nano"), false);
    const sheet = readFileSync(new URL("../src/components/app/reperage/reperage-3d.tsx", import.meta.url), "utf8");
    const tool = readFileSync(new URL("../src/components/app/reperage/reperage-tool.tsx", import.meta.url), "utf8");
    assert.match(sheet, /data-rep3d-model=\{CADRE_DEFAULT_MODEL\}/);
    assert.doesNotMatch(`${sheet}\n${tool}`, /control-structure|dec-structure|openStudioTool\("dec-structure"\)/);
    // Seedream 5.5 stays out: it was not a choice on this sheet.
    assert.doesNotMatch(`${sheet}\n${tool}`, /img-seedream|seedream-5/);
  });

  it("shows the measured 13 when a Router estimate ceiling is unusable, and SeedVR2 as about 2", () => {
    assert.equal(cadreShownCredits(371), 13);
    assert.equal(cadreShownCredits(0.3), 13);
    assert.equal(cadreQuote(1)?.credits, 13);
    const seed = creditQuote("ret-finaliser");
    assert.equal(seed?.credits, 2.11);
    assert.equal(formatCredits(seed!.credits), "2");
  });
});
