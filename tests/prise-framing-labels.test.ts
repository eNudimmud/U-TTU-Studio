import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CADRAGES, CADRAGE_LABEL, CAMERAS, CAMERA_LABEL } from "../src/lib/prise/copy.ts";
import { CADRAGE_FRAMING, cadrageLabel, storyboardCadrageLabel, cameraMoveLabel, filmCameraTerm, shortTerm } from "../src/lib/prise/framing-terms.ts";
import { FRAMING_CARDS } from "../src/lib/sections/framing.ts";
import { CAMERAS as FILM_CAMERAS } from "../src/lib/film/reglages.ts";
import { CADRAGES as SB_CADRAGES } from "../src/lib/storyboard/storyboard.ts";

const LOCALES = ["en", "fr", "de", "es"] as const;
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const catalogs = Object.fromEntries(LOCALES.map(code => [code, JSON.parse(read(`messages/${code}.json`))]));

test("PRISE shot names are the Framing · shots card names, in all four languages", () => {
  for (const cadrage of CADRAGES) {
    const card = FRAMING_CARDS.find(item => item.id === CADRAGE_FRAMING[cadrage].card)!;
    for (const code of LOCALES) {
      assert.equal(cadrageLabel(cadrage, code), shortTerm(card.terms[code]), `${cadrage} ${code}`);
      assert.equal(catalogs[code].r7.cadrage[cadrage], cadrageLabel(cadrage, code), `messages ${code} r7.cadrage.${cadrage} drifted`);
      assert.doesNotMatch(cadrageLabel(cadrage, code), /[()]/);
    }
    assert.equal(CADRAGE_LABEL[cadrage], cadrageLabel(cadrage, "fr"));
  }
  for (const move of CAMERAS) for (const code of LOCALES) assert.ok(cameraMoveLabel(move, code).trim(), `${move} ${code}`);
  for (const move of CAMERAS) assert.equal(CAMERA_LABEL[move], cameraMoveLabel(move, "fr"));
  for (const camera of FILM_CAMERAS) for (const code of LOCALES) assert.ok(filmCameraTerm(camera, code).trim());
});

test("the waist-up shot is no longer called « plan moyen », and the shot sizes sit on the right step", () => {
  // `moyen` is sent as "medium shot, waist up": in French that is a plan rapproché taille, not a plan moyen (full figure).
  assert.match(read("src/lib/prise/prompt.ts"), /moyen: "medium shot, waist up"/);
  assert.equal(cadrageLabel("moyen", "fr"), "Plan rapproché taille");
  assert.notEqual(cadrageLabel("moyen", "fr"), "Plan moyen");
  assert.equal(cadrageLabel("americain", "fr"), "Plan américain");
  assert.equal(cadrageLabel("americain", "en"), "Cowboy shot");
  assert.deepEqual(["large", "moyen", "rapproche", "gros", "tgp"].map(c => cadrageLabel(c as never, "de")), ["Totale", "Halbnahe", "Nahe", "Großaufnahme", "Detail"]);
  assert.equal(cadrageLabel("moyen", "es"), "Plano medio");
  assert.equal(cadrageLabel("large", "en"), "Wide shot");
});

test("the text sent to the model is unchanged by the label work", () => {
  const prompt = read("src/lib/prise/prompt.ts");
  for (const line of ['large: "wide shot, full figure"', 'americain: "cowboy shot, mid-thigh up"', 'fixe: "static camera, locked-off"', 'suivi: "tracking shot following the subject"']) assert.ok(prompt.includes(line), line);
  assert.doesNotMatch(prompt, /CADRAGE_LABEL|framing-terms/);
});

test("the storyboard shot chips use the same card names, and the storyboard model text is unchanged", () => {
  for (const code of LOCALES) {
    const sheet = JSON.parse(read(`messages/storyboard/${code}.json`)).storyboard.sheet.cadrage;
    for (const c of SB_CADRAGES) assert.equal(sheet[c], storyboardCadrageLabel(c, code), `storyboard ${code} ${c} drifted`);
  }
  assert.equal(storyboardCadrageLabel("moyen", "fr"), "Plan rapproché taille");
  assert.equal(storyboardCadrageLabel("moyen", "de"), "Halbnahe");
  assert.equal(storyboardCadrageLabel("detail", "en"), "Detail shot");
  const prompt = read("src/lib/storyboard/prompt.ts");
  for (const line of ['large: "Wide shot."', 'moyen: "Medium shot."', 'serre: "Close-up."', 'detail: "Detail shot."']) assert.ok(prompt.includes(line), line);
});
