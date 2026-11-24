// Acting direction for Eleven v4. Tags come from the emotion of the line, never from a fixed scene.
// Comfy stays mocked: these tests never open a network.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { messageAt } from "../src/lib/agent/uttu.ts";
import { parseIntent } from "../src/lib/cinema/intent.ts";
import { INTENT_SYSTEM_PROMPT } from "../src/lib/cinema/intent-workflow.ts";
import type { IntentContext } from "../src/lib/cinema/types.ts";
import { diriger, langueSure } from "../src/lib/son/direction.ts";
import { creditQuote, creditRoute } from "../src/lib/router/catalog.ts";
import { stemGraph } from "../src/lib/creation/stem.ts";
import { generiqueGraph } from "../src/lib/outils/generique.ts";
import { appliquerRepliques, promptRepliques } from "../src/lib/storyboard/repliques.ts";
import { planVide, storyboardVide, trouverPlan } from "../src/lib/storyboard/storyboard.ts";

const RACHEL = "21m00Tcm4TlvDq8ikWAM";
const tag = (text: string, emotion?: string) => diriger(text, emotion ? { emotion } : {}).tag;

describe("acting direction is generic", () => {
  it("uses one English tag for the same emotion in French, German, Spanish and English", () => {
    const joy = [
      diriger("Le train part à midi.", { emotion: "joie" }),
      diriger("Der Zug fährt am Mittag.", { emotion: "Freude" }),
      diriger("El tren sale al mediodía.", { emotion: "alegría" }),
      diriger("The train leaves at noon.", { emotion: "joy" }),
    ];
    for (const line of joy) assert.equal(line.tag, "[excited]");
    assert.equal(joy[0].text, "[excited] Le train part à midi.");
    assert.equal(joy[1].text, "[excited] Der Zug fährt am Mittag.");

    const quiet = [
      diriger("Reste tout près.", { emotion: "chuchote" }),
      diriger("Bleib ganz nah.", { emotion: "flüstern" }),
      diriger("Quédate muy cerca.", { emotion: "susurro" }),
      diriger("Stay very close.", { emotion: "whisper" }),
    ];
    for (const line of quiet) assert.equal(line.tag, "[whispers]");

    const laugh = [
      diriger("Ah ah, on l'a échappé belle."),
      diriger("Haha, das war knapp."),
      diriger("Jaja, estuvo cerca."),
      diriger("Haha, that was close."),
    ];
    for (const line of laugh) assert.equal(line.tag, "[laughs]");
  });

  it("keeps the tag when the nouns change, and keeps punctuation and capitals", () => {
    const door = diriger("I can't believe the door is open!");
    const window = diriger("I can't believe the window is shut!");
    assert.equal(door.tag, window.tag);
    assert.equal(door.tag, "[excited]");
    assert.equal(diriger("Attends...").text, "[hesitant] Attends...");
    assert.equal(diriger("NON, REVIENS !").tag, "[shouting]");
    assert.match(diriger("NON, REVIENS !").text, /NON, REVIENS !/);
  });

  it("does not add a second tag, and reads the shot action when the line is flat", () => {
    assert.equal(diriger("[sad] Je reste.", { emotion: "joie" }).text, "[sad] Je reste.");
    assert.equal(diriger("Vier.", { action: "Sie flüstert die Zahl." }).tag, "[whispers]");
    assert.equal(diriger("Four.", { action: "She whispers the total." }).text, "[whispers] Four.");
    assert.equal(diriger("Bonjour.").tag, null);
    assert.equal(diriger("Bonjour.").text, "Bonjour.");
  });

  it("sets a language code only when the text is clearly one language", () => {
    assert.equal(langueSure("Je suis vraiment là avec toi."), "fr");
    assert.equal(langueSure("Das ist wirklich unglaublich und auch wahr."), "de");
    assert.equal(langueSure("El tren sale y yo me quedo."), "es");
    assert.equal(langueSure("The train leaves and we stay."), "en");
    assert.equal(langueSure("Ok."), null);
    assert.equal(langueSure("a".repeat(40)), null);
  });

  it("does not hard-code a scene in the direction module", () => {
    const source = readFileSync(new URL("../src/lib/son/direction.ts", import.meta.url), "utf8");
    assert.equal(/brawndo|lighthouse|hatch|countdown|nora|uttu/i.test(source), false);
    assert.match(source, /English/);
  });
});

describe("voice and dialogue send the directed text", () => {
  it("routes voice-over to eleven v4, one turn, with the v4 price", () => {
    const route = creditRoute("son-voix");
    assert.ok(route);
    assert.equal(route.model, "elevenlabs/eleven_v4");
    assert.equal(route.delivery, "sync");
    const flat = route.build({ prompt: "a".repeat(80), aspect: "horizontal" });
    const inputs = flat.inputs as { text: string; voice_id: string }[];
    assert.equal(inputs.length, 1);
    assert.equal(inputs[0].text, "a".repeat(80));
    assert.equal(inputs[0].voice_id === RACHEL, false);
    assert.deepEqual(flat.settings, { stability: 0.35 });
    assert.equal("language_code" in flat, false);
    assert.equal(JSON.stringify(flat).includes("model_provider"), false);
    assert.equal(/\bfal\b|fal\//.test(JSON.stringify(flat)), false);

    const played = route.build({ prompt: "Je n'arrive pas à y croire !", aspect: "horizontal" });
    const line = (played.inputs as { text: string }[])[0].text;
    assert.match(line, /^\[excited\] Je n'arrive pas à y croire !$/);
    assert.equal(played.language_code, "fr");
    assert.equal(creditQuote("son-voix", { prompt: "a".repeat(1000) })?.credits, 24.14);
    assert.equal(creditQuote("son-voix", { prompt: "a".repeat(1000) })?.high, 36.21);
    const spaced = `${"ab ".repeat(333)}a`;
    assert.equal(spaced.length, 1000);
    assert.equal(creditQuote("son-voix", { prompt: spaced })?.credits, 24.14);
    assert.equal(creditQuote("son-voix", { prompt: "a".repeat(133) })?.credits, 3.21);
    assert.notEqual(creditQuote("son-voix", { prompt: "a".repeat(1000) })?.credits, 2.26);
    assert.deepEqual(creditQuote("son-voix", { prompt: "   " }), { credits: 24.14, high: 36.21 });
    for (const locale of ["en", "fr", "de", "es"]) {
      const messages = JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), "utf8"));
      const name = messageAt(messages, "outils.modelName.son-voix");
      assert.equal(name, "Eleven v4", locale);
      assert.equal(String(name).includes("HeyGen"), false, locale);
    }
  });

  it("keeps a line that already has brackets, and prices the tagged text", () => {
    const route = creditRoute("son-voix")!;
    const kept = route.build({ prompt: "[whispers] Déjà écrit.", aspect: "horizontal" });
    assert.equal((kept.inputs as { text: string }[])[0].text, "[whispers] Déjà écrit.");
    const excited = "Super !";
    const sent = (route.build({ prompt: excited, aspect: "horizontal" }).inputs as { text: string }[])[0].text;
    assert.equal(creditQuote("son-voix", { prompt: excited })?.credits, Math.max(0.01, Math.round(24.14 * sent.length / 10) / 100));
  });

  it("sends one dialogue line as one turn, with a distinct voice per speaker", () => {
    const route = creditRoute("son-dialogue")!;
    assert.equal(route.model, "elevenlabs/eleven_v4");
    const body = route.build({
      prompt: "Ada: Attends...\nBea: Haha, maintenant !\nAda: D'accord.",
      aspect: "horizontal",
    });
    const inputs = body.inputs as { text: string; voice_id: string }[];
    assert.equal(inputs.length, 3);
    assert.match(inputs[0].text, /^\[hesitant\] Attends\.\.\.$/);
    assert.match(inputs[1].text, /^\[laughs\] /);
    assert.equal(inputs[0].voice_id, inputs[2].voice_id);
    assert.notEqual(inputs[0].voice_id, inputs[1].voice_id);
    assert.equal(inputs.some(turn => turn.voice_id === RACHEL), false);
    assert.deepEqual(body.settings, { stability: 0.35 });
    assert.equal(JSON.stringify(body).includes("model_provider"), false);
    const plain = route.build({ prompt: "First line stays.\nSecond line stays.", aspect: "horizontal" });
    const turns = plain.inputs as { text: string; voice_id: string }[];
    assert.equal(turns.length, 2);
    assert.equal(turns[0].text, "First line stays.");
    assert.equal(turns[1].text, "Second line stays.");
    assert.notEqual(turns[0].voice_id, turns[1].voice_id);
  });

  it("keeps eleven v4 on the voice graph and lowers stability", () => {
    const voice = stemGraph({ kind: "voix", text: "Bonjour, je suis là !", seed: 3 });
    assert.equal(voice.stem?.inputs.model, "eleven_v4");
    assert.equal(voice.stem?.inputs.stability, 0.35);
    assert.ok(Number(voice.stem?.inputs.stability) < 0.5);
    assert.match(String(voice.stem?.inputs.text), /^\[excited\] Bonjour, je suis là !$/);
    assert.equal(voice.stem?.inputs.language_code, "fr");
    const quiet = stemGraph({ kind: "voix", text: "[calm] Bonjour.", seed: 1 });
    assert.equal(quiet.stem?.inputs.text, "[calm] Bonjour.");
  });

  it("patches the dialogue graph one line per turn, Roger then Laura", () => {
    const graph = generiqueGraph({
      template: "api_elevenlabs_v4_text_to_dialogue",
      files: {},
      prompt: "Ada: Attends...\nBea: Haha, maintenant !",
      seed: 4,
      prefix: "audio/test",
    });
    const node = graph["218"].inputs;
    assert.equal(node.model, "eleven_v4");
    assert.equal(node.stability, 0.35);
    assert.equal(node.inputs, "2");
    assert.match(String(node["inputs.text1"]), /^\[hesitant\] Attends\.\.\.$/);
    assert.match(String(node["inputs.text2"]), /^\[laughs\] /);
    assert.deepEqual(node["inputs.voice1"], ["211", 0]);
    assert.deepEqual(node["inputs.voice2"], ["219", 0]);
  });
});

describe("Uttu and Suggest lines ask for tags without rewriting the visitor", () => {
  const context: IntentContext = {
    scope: { projectId: "demo", storyboardId: "b1" }, locale: "fr", selectedShotId: null, storyboardRevision: 0,
    shots: [], references: [], capabilities: [], narrative: "",
  };

  it("tells Uttu to write an audio tag, and fills one in when the line is flat but emotional", () => {
    assert.match(INTENT_SYSTEM_PROMPT, /\[excited\]/);
    assert.match(INTENT_SYSTEM_PROMPT, /\[whispers\]/);
    const raw = JSON.stringify({
      creativeGoal: "A line",
      expectedResult: "The shot has a line",
      operations: [{
        kind: "storyboard.create",
        scope: context.scope,
        shots: [{ titre: "Cri", action: "Quelqu'un crie.", dialogue: { type: "replique", qui: null, texte: "Reviens." } }],
      }],
      rationale: "",
      unresolved: [],
    });
    const parsed = parseIntent(raw, context, { operationId: "op-1", source: "conversation", userText: "une réplique" });
    assert.equal(parsed.status, "valid");
    const op = parsed.status === "valid" ? parsed.envelope.operations[0] : null;
    const texte = op && op.kind === "storyboard.create" ? op.shots[0].dialogue.texte : "";
    assert.match(texte, /^\[shouting\] Reviens\.$/);
  });

  it("Suggest lines asks for tags and stores them beside the visitor's own text", () => {
    const board = storyboardVide({ id: "s", titre: "Soir", idee: "Une soirée.", now: "2026-11-24T00:00:00.000Z" });
    board.sequences.push({
      id: "s1", titre: "Soir", resume: "",
      plans: [{
        ...planVide("p1"),
        action: "Quelqu'un attend.",
        dialogue: { type: "replique", qui: null, texte: "Je reste.", source: "visiteur", propositions: [] },
      }],
    });
    const demande = promptRepliques(board, "de");
    assert.match(demande.system, /\[laughs\]/);
    assert.match(demande.system, /\[sighs\]/);
    const next = appliquerRepliques(board, new Map([["p1", ["Haha, endlich !", "Adieu."]]]));
    const plan = trouverPlan(next, "p1")!.plan;
    assert.equal(plan.dialogue.texte, "Je reste.");
    assert.match(plan.dialogue.propositions[0] ?? "", /^\[laughs\] /);
    assert.equal(plan.dialogue.propositions[1], "Adieu.");
  });
});
