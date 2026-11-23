import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stemGraph } from "../src/lib/creation/stem.ts";
import { creditRoute } from "../src/lib/router/catalog.ts";
import { outilParId } from "../src/lib/outils/catalogue.ts";

// 22.11: « Musique simple » showed « Pika » for its second option, which sends Sonilo
// (SoniloTextToMusic on Comfy Cloud, no Router route). The sheet names the model that runs.
test("the music option that runs Sonilo is named Sonilo in every language", () => {
  const outil = outilParId("son-musique");
  assert.ok(outil);
  assert.equal(outil.template, "api_sonilo_t2m");
  assert.equal(creditRoute("son-musique"), null);
  const classes = Object.values(stemGraph({ kind: "musique", text: "a calm piano", seed: 1 })).map(node => node.class_type);
  assert.ok(classes.includes("SoniloTextToMusic"), classes.join(","));
  for (const lang of ["fr", "en", "de", "es"]) {
    const messages = JSON.parse(readFileSync(`messages/${lang}.json`, "utf8"));
    assert.equal(messages.outils.modelName["son-musique"], "Sonilo", lang);
  }
});
