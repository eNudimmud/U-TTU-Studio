// Sound batch 2: one voice per speaker, takes, crowd. Comfy and the router stay mocked.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { FICHIERS_APERCU, CATALOGUE_VOIX } from "../src/lib/son/catalogue-voix.ts";
import { devisFoule, planFoule, voixFouleConnues } from "../src/lib/son/foule.ts";
import { ajouterCouts } from "../src/lib/son/lot.ts";
import { filtreConcat, filtreFoule } from "../src/lib/son/mix.ts";
import { appelDePlus, devisPrises, planPrises } from "../src/lib/son/prises.ts";
import { VOIX_ID, corpsDialogue, corpsVoix, toursDialogue } from "../src/lib/son/voix.ts";
import { classifyComfy } from "../src/lib/comfy-proxy.ts";
import { origineAcceptee } from "../src/lib/son/origine.ts";
import { creditQuote } from "../src/lib/router/catalog.ts";
import { generiqueGraph } from "../src/lib/outils/generique.ts";

const JESSICA = "cgSgspJ2msm6clMCkdW9";
const LINES = "Ada: Bonjour.\nBea: Au revoir.";
const FR = "Nora: Tu as entendu ? Il y a quelqu'un dans l'escalier...\nMax: Reste derrière moi, et pas un bruit.\nNora: Je ne vais nulle part sans toi !";

function noModel(body: unknown) {
  const text = JSON.stringify(body);
  assert.equal(text.includes("model_provider"), false);
  assert.equal(text.includes("\"model\""), false);
}

describe("dialogue voices", () => {
  it("keeps Roger then Laura, and Sarah for a voice-over, until the visitor picks", () => {
    const tours = toursDialogue(LINES);
    assert.deepEqual(tours.map(tour => tour.voiceId), [VOIX_ID.roger, VOIX_ID.laura]);
    assert.deepEqual(tours.map(tour => tour.node), ["211", "219"]);
    const voice = corpsVoix("Bonjour.");
    assert.equal((voice.inputs as { voice_id: string }[])[0].voice_id, VOIX_ID.sarah);
    noModel(voice);
  });

  it("sends the picked catalogue voice and ignores an unknown id", () => {
    const body = corpsDialogue(LINES, { voices: { ada: JESSICA, bea: "not-a-voice" }, seed: 7 });
    const inputs = body.inputs as { voice_id: string }[];
    assert.equal(inputs[0].voice_id, JESSICA);
    assert.equal(inputs[1].voice_id, VOIX_ID.laura);
    assert.equal(body.seed, 7);
    noModel(body);
    noModel(corpsVoix("Hello there.", { voiceId: JESSICA, seed: 3 }));
  });

  it("keeps the GPU graph on Roger and Laura except when one of those two is chosen", () => {
    const slot = (graph: ReturnType<typeof generiqueGraph>) => (graph["218"].inputs["inputs.voice1"] as [string, number])[0];
    const jessica = generiqueGraph({ template: "api_elevenlabs_v4_text_to_dialogue", files: {}, prompt: LINES, seed: 1, prefix: "t", voices: { ada: JESSICA } });
    assert.equal(slot(jessica), "211");
    const laura = generiqueGraph({ template: "api_elevenlabs_v4_text_to_dialogue", files: {}, prompt: LINES, seed: 1, prefix: "t", voices: { ada: VOIX_ID.laura } });
    assert.equal(slot(laura), "219");
  });
});

describe("takes", () => {
  it("sends one dialogue call at one take, and one call per line when the visitor asks for more", () => {
    const one = planPrises({ prompt: LINES, mode: "ligne", takes: 1, seeds: [11, 12, 13] });
    assert.equal(one.length, 1);
    assert.equal(one[0].call.tool, "son-dialogue");
    const two = planPrises({ prompt: LINES, mode: "ligne", takes: 2, voices: { ada: JESSICA }, seeds: [1, 2, 3, 4] });
    assert.equal(two.length, 4);
    assert.deepEqual(two.map(item => item.call.tool), ["son-voix", "son-voix", "son-voix", "son-voix"]);
    assert.deepEqual(two.map(item => item.call.seed), [1, 2, 3, 4]);
    assert.equal(two[0].call.voiceId, JESSICA);
    const tagged = planPrises({ prompt: "Ada: Tu es là ?", mode: "ligne", takes: 2, seeds: [1, 2] });
    assert.equal(tagged[0].call.prompt.startsWith("[curious] "), true);
    const whole = planPrises({ prompt: LINES, mode: "dialogue", takes: 2, seeds: [8, 9] });
    assert.equal(whole.length, 2);
    assert.deepEqual(whole.map(item => item.call.tool), ["son-dialogue", "son-dialogue"]);
    assert.notEqual(whole[0].call.seed, whole[1].call.seed);
    noModel(two[0].call);
  });

  it("prices the French example at 3.35 for one pass and 6.70 for two, per call then summed", () => {
    const devis = devisPrises({ prompt: FR, mode: "ligne", takes: 2 });
    assert.deepEqual(devis.perLine.map(row => row.chars), [61, 36, 42]);
    assert.deepEqual(devis.perLine.map(row => row.credits), [1.47, 0.87, 1.01]);
    assert.equal(devis.one, 3.35);
    assert.equal(devis.chars, 139);
    assert.equal(devis.total, 6.7);
    assert.equal(devis.assembly, 0);
    const combined = devisPrises({ prompt: FR, mode: "dialogue", takes: 2 });
    assert.equal(combined.one, 3.36);
    assert.equal(combined.total, 6.72);
    assert.equal(devisPrises({ prompt: FR, mode: "ligne", takes: 1 }).one, combined.one);
    assert.equal(appelDePlus({ prompt: FR, mode: "ligne", line: 1, seed: 4 }).tool, "son-voix");
  });
});

describe("crowd", () => {
  it("quotes four voices, two beds and one ambience, and skips the voices when the shout is empty", () => {
    const priced = devisFoule({ shout: "On a gagné !", voices: 4, seconds: 5, ambience: "Stade plein" });
    assert.deepEqual(priced.voices.map(row => row.chars), [23, 22, 21, 23]);
    assert.equal(priced.voiceCredits, 2.16);
    assert.equal(priced.each, 0.54);
    assert.equal(priced.crowd[0].credits, 2.46);
    assert.equal(priced.ambience.credits, 2.46);
    assert.equal(priced.total, 9.54);
    assert.equal(priced.mix, 0);
    assert.equal(devisFoule({ shout: "", voices: 4, seconds: 5 }).total, 7.38);
    assert.equal(devisFoule({ shout: "On a gagné !", voices: 4, seconds: 10 }).total, 16.92);
    assert.equal(creditQuote("son-foule", { prompt: "On a gagné !", crowdVoices: 4, seconds: 5 })?.credits, 9.54);
    assert.equal(creditQuote("son-foule")?.credits, 7.38);
    const plan = planFoule({ shout: "On a gagné !", voices: 4, seconds: 5, ambience: "Stade plein", seeds: [1, 2, 3, 4, 5, 6, 7] });
    assert.deepEqual(plan.map(call => call.tool), ["son-voix", "son-voix", "son-voix", "son-voix", "son-bruitage", "son-bruitage", "son-bruitage"]);
    assert.equal(new Set(plan.map(call => call.seed)).size, 7);
    assert.equal(plan[4].seconds, 5);
    assert.equal(plan[4].prompt.includes("Stade plein"), true);
    for (const call of plan) noModel(call);
    assert.equal(voixFouleConnues(), true);
  });
});

describe("the bill and the previews", () => {
  it("does not count a generation twice and drops the sum when a header is missing", () => {
    const once = ajouterCouts({ ids: [], credits: 0 }, [{ id: "a", credits: 1.47 }, { id: "b", credits: 0.87 }]);
    assert.equal(once.credits, 2.34);
    const replay = ajouterCouts(once, [{ id: "a", credits: 1.47 }]);
    assert.equal(replay.credits, 2.34);
    assert.equal(ajouterCouts(once, [{ id: "c", credits: null }]).credits, null);
  });

  it("builds a local mix and lists one preview file per catalogue voice", () => {
    assert.match(filtreConcat(3), /apad=pad_dur=0\.18/);
    assert.match(filtreConcat(3), /concat=n=3/);
    assert.match(filtreFoule(4), /amix=/);
    assert.match(filtreFoule(4), /pan=stereo/);
    const local = new Request("http://localhost:3000/api/son/foule", { method: "POST", headers: { origin: "http://127.0.0.1:3000", host: "127.0.0.1:3000", "sec-fetch-site": "same-origin" } });
    assert.equal(origineAcceptee(local), true);
    const crossed = new Request("http://127.0.0.1:3000/api/son/foule", { method: "POST", headers: { origin: "https://evil.example", host: "127.0.0.1:3000", "sec-fetch-site": "cross-site" } });
    assert.equal(origineAcceptee(crossed), false);
    assert.equal(classifyComfy(new URL("http://127.0.0.1:3000/api/son/foule")).kind, "ignore");
    assert.equal(classifyComfy(new URL("http://127.0.0.1:3000/api/son/assemble")).kind, "ignore");
    assert.equal(classifyComfy(new URL("http://127.0.0.1:3000/api/prompt")).kind, "proxy");
    assert.equal(CATALOGUE_VOIX.length, 21);
    assert.equal(FICHIERS_APERCU.length, 21);
    assert.deepEqual(FICHIERS_APERCU, CATALOGUE_VOIX.map(voix => `public/voix/${voix.id}.mp3`));
  });

  it("has the new copy in English, French, German and Spanish", () => {
    for (const locale of ["en", "fr", "de", "es"]) {
      const messages = JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), "utf8"));
      const lot = messages.outils.sonLot;
      for (const key of ["promptHint", "voices", "takes", "create", "pick", "assemble", "shout", "ambience", "createCrowd", "free"]) {
        assert.equal(typeof lot[key], "string", `${locale} ${key}`);
      }
      assert.equal(typeof lot.cues.ask, "string");
      assert.equal(messages.outils.t["son-foule"].title.length > 0, true);
      assert.equal(messages.outils.modelName["son-foule"], "ElevenLabs");
    }
    const fr = JSON.parse(readFileSync(new URL("../messages/fr.json", import.meta.url), "utf8")).outils.sonLot;
    assert.equal(JSON.stringify(fr).includes("vous"), false);
    assert.equal(JSON.stringify(fr).toLowerCase().includes("mira"), false);
  });
});
