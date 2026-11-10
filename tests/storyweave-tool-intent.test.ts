import assert from "node:assert/strict";
import test from "node:test";
import { filtreOutils, type StudioPrefs } from "../src/lib/studio-prefs.ts";
import { studioToolBindings } from "../src/lib/storyweave/studio-tools.ts";
import { OUTILS } from "../src/lib/outils/catalogue.ts";
import { TOOL_RULE_TARGETS, toolForRequest, toolPlan } from "../src/lib/storyweave/tool-intent.ts";

const open: StudioPrefs = { openWeightsOnly: true, nanoBanana: false, partenaires: false, engine: "h3", engineManual: false };
const bindings = studioToolBindings(filtreOutils(open));
const pick = (text: string, take = false) => toolForRequest(text, bindings, take)?.toolId ?? null;

test("plain requests reach every family of the shared catalogue, in four languages", () => {
  assert.equal(pick("Add some soft piano music under the ending"), "son-musique-ouverte");
  assert.equal(pick("Ajoute une musique douce sur la fin"), "son-musique-ouverte");
  assert.equal(pick("Füge leise Musik hinzu"), "son-musique-ouverte");
  assert.equal(pick("Añade música suave al final"), "son-musique-ouverte");
  assert.equal(pick("Record the narration for shot 2"), "son-voix-ouverte");
  assert.equal(pick("Enregistre la voix off du plan 2"), "son-voix-ouverte");
  assert.equal(pick("Change the voice of Kai"), "son-clone");
  assert.equal(pick("Change de voix pour ce plan"), "son-clone");
  assert.equal(pick("Separate the voice from the music"), "son-separer");
  assert.equal(pick("Add sound effects of rain"), "son-bruitage-ouvert");
  assert.equal(pick("Make her speak this line"), "vid-parler");
  assert.equal(pick("Fais parler le personnage"), "vid-parler");
  assert.equal(pick("Cut the shot on the beat"), "vid-h3-audio");
  assert.equal(pick("Upscale this shot", true), "vid-finaliser");
  assert.equal(pick("Upscale this picture"), "ret-finaliser");
  assert.equal(pick("Remove the background"), "ret-detourer");
  assert.equal(pick("Make the shot longer", true), "vid-prolonger");
  assert.equal(pick("Widen the frame", true), "vid-recadrer");
  assert.equal(pick("Relight the portrait warmer"), "ret-eclairer-ouvert");
  assert.equal(pick("Slow motion please", true), "vid-fluidifier");
  assert.equal(pick("Show it from other angles"), "ret-camera");
  assert.equal(pick("Make a 3D model of the lamp"), "3d-ouvert");
  assert.equal(pick("Animate this picture"), "vid-wan");
});

test("a hidden or unwired tool is still proposed with its reason, never swapped silently", () => {
  const dub = toolForRequest("Dub this into Spanish", bindings, true);
  assert.equal(dub?.toolId, "vid-doubler");
  const binding = bindings.find(item => item.id === "vid-doubler")!;
  assert.equal(toolPlan(binding, { text: true, image: true, image2: false, video: true, audio: false, audio2: false, consent: false }).blocked, "hidden");
  const stt = bindings.find(item => item.id === "son-transcrire")!;
  assert.equal(toolPlan(stt, { text: true, image: false, image2: false, video: false, audio: true, audio2: false, consent: false }).blocked, "soon");
});

test("story text is not a tool request", () => {
  assert.equal(pick("A quiet walk at night, one line at the gate."), null);
  assert.equal(pick("Two friends meet in the rain and talk about the past."), null);
  assert.equal(pick("Une marche tranquille la nuit, une réplique au portail."), null);
  assert.equal(pick("Make shot 2 shorter and closer"), null);
});

test("missing inputs block the run and name what is missing", () => {
  const clone = bindings.find(item => item.id === "son-clone")!;
  const plan = toolPlan(clone, { text: true, image: false, image2: false, video: false, audio: true, audio2: false, consent: false });
  assert.equal(plan.blocked, "missing");
  assert.deepEqual(plan.missing, ["audio2", "consent"]);
});

test("every sound tool of the catalogue is reachable from a plain request, and every target is a real tool", () => {
  const ids = new Set(OUTILS.map(item => item.id));
  for (const id of TOOL_RULE_TARGETS) assert.ok(ids.has(id), id);
  for (const tool of OUTILS.filter(item => item.famille === "son" || item.sortie === "audio")) assert.ok(TOOL_RULE_TARGETS.includes(tool.id), tool.id);
  // The shot sheet and the Audio view list the whole catalogue: no reduced subset.
  assert.equal(bindings.length, OUTILS.length);
});
