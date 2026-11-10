import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { OUTILS } from "../src/lib/outils/catalogue.ts";
import { filtreOutils, type StudioPrefs } from "../src/lib/studio-prefs.ts";
import { proposeAudio, studioToolBindings, type ToolHave } from "../src/lib/storyweave/studio-tools.ts";

const prefs: StudioPrefs = { openWeightsOnly: false, nanoBanana: true, partenaires: true, engine: "h3", engineManual: false };
const none: ToolHave = { text: false, image: false, image2: false, video: false, audio: false, audio2: false, consent: false };

test("StoryWeave maps every studio tool once, through the studio filter", () => {
  const filters = filtreOutils(prefs);
  const bindings = studioToolBindings(filters);
  assert.deepEqual(bindings.map(item => item.id), OUTILS.map(item => item.id));
  assert.equal(new Set(bindings.map(item => item.id)).size, OUTILS.length);
  assert.equal(bindings.every(item => item.invoke === "runOutil"), true);
  const source = readFileSync(new URL("../src/lib/storyweave/studio-tools.ts", import.meta.url), "utf8");
  assert.equal(source.includes("fetch("), false);
  assert.equal(source.includes("submit("), false);
});

test("sound tools keep their real roles, and a text-only voice is not run", () => {
  const filters = filtreOutils(prefs);
  const bindings = studioToolBindings(filters);
  const role = (id: string) => bindings.find(item => item.id === id);
  assert.equal(role("son-voix-ouverte")?.audioRole, "voice");
  assert.equal(role("son-voix")?.audioRole, "voice");
  assert.equal(role("son-dialogue")?.audioRole, "dialogue");
  assert.equal(role("son-musique-ouverte")?.audioRole, "music");
  assert.equal(role("son-musique")?.audioRole, "music");
  assert.equal(role("son-musique-video")?.audioRole, "music");
  assert.equal(role("son-bruitage-ouvert")?.audioRole, "effect");
  assert.equal(role("son-bruitage")?.audioRole, "effect");
  assert.equal(role("son-bruitage-video")?.audioRole, "effect");
  assert.equal(role("son-separer")?.audioRole, "process");
  assert.equal(role("son-clone")?.state, "pret");
  assert.equal(role("son-clone")?.basis, "estimated");
  assert.deepEqual(role("son-clone")?.needs, { text: false, image: false, image2: false, video: false, audio: true, audio2: true, consent: true });
  assert.equal(role("vid-h3-audio")?.state, "pret");
  assert.equal(role("vid-h3-audio")?.audioRole, "align");
  assert.equal(role("son-transcrire")?.state, "bientot");
  assert.equal(role("vid-parler")?.audioRole, "align");
  assert.equal(role("vid-levres")?.audioRole, "align");
  assert.equal(role("vid-doubler")?.audioRole, "align");
  assert.equal(role("son-voix")?.state, "masque");
  assert.equal(role("son-voix-ouverte")?.state, "pret");
  assert.equal(role("son-voix-ouverte")?.basis, "measured");
  const voice = proposeAudio("voice", { ...none, text: true }, filters);
  assert.equal(voice?.binding.id, "son-voix-ouverte");
  assert.deepEqual(voice?.missing, ["audio", "consent"]);
  assert.equal(voice?.hidden.some(item => item.id === "son-voix"), true);
  const music = proposeAudio("music", { ...none, text: true }, filters);
  assert.equal(music?.binding.id, "son-musique-ouverte");
  assert.deepEqual(music?.missing, []);
  assert.equal(music?.binding.state, "pret");
  const align = proposeAudio("align", { ...none, text: true, image: true }, filters);
  assert.equal(align?.binding.id, "vid-parler");
  assert.deepEqual(align?.missing, ["audio"]);
});

test("the mapping doc names every catalogue tool", () => {
  const doc = readFileSync(new URL("../docs/storyweave-launch/TOOLS.md", import.meta.url), "utf8");
  for (const outil of OUTILS) assert.equal(doc.includes(`| ${outil.id} |`), true, outil.id);
  assert.equal(doc.includes("runOutil"), true);
  assert.equal(doc.includes("son-voix-ouverte"), true);
  assert.equal(doc.includes("son-musique-ouverte"), true);
  assert.equal(doc.includes("son-bruitage-ouvert"), true);
  assert.equal(doc.includes("son-separer"), true);
  assert.equal(doc.includes("vid-parler"), true);
});
