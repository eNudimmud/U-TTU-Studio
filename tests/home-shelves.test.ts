import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { OUTILS, outilsPublics, outilEtat } from "../src/lib/outils/catalogue.ts";
import { fixRowOf, groupByShelf, PHASE_OF, PHASES, SHELF_ORDER, shelfOf } from "../src/lib/outils/shelves.ts";
import { jobsOnShelf } from "../src/lib/workflow-import/jobs.ts";

const card = (id: string) => outilsPublics().find(item => item.id === id)!;

describe("tools sections", () => {
  it("keeps nine sections in production order and sends every ready tool to exactly one of them", () => {
    assert.deepEqual([...SHELF_ORDER], ["creer", "cast", "set", "3d", "video", "retoucher", "son", "finish", "montage"]);
    assert.deepEqual([...PHASES], ["prepare", "shoot", "fix", "finish"]);
    assert.deepEqual(SHELF_ORDER.map(id => PHASE_OF[id]), ["prepare", "prepare", "prepare", "prepare", "shoot", "fix", "finish", "finish", "finish"]);
    const ready = outilsPublics();
    const groups = groupByShelf(ready);
    const placed = SHELF_ORDER.flatMap(id => groups[id]);
    assert.equal(placed.length, ready.length);
    const ids = new Set(placed.map(item => item.id));
    for (const item of ready) {
      assert.equal(ids.has(item.id), true, item.id);
      assert.equal(groups[shelfOf(item)].some(other => other.id === item.id), true);
      assert.equal(outilEtat(item).kind, "pret");
      assert.equal(item.bientot, undefined);
    }
  });

  it("moves the tools that sat in the wrong row", () => {
    const expected: Record<string, string> = {
      "mont-titre": "montage",
      "vid-effacer-video": "retoucher", "vid-fond-video": "retoucher", "vid-vert": "retoucher", "vid-fond-remplacer": "retoucher",
      "vid-levres": "retoucher", "vid-restyle": "retoucher", "vid-recadrer": "retoucher",
      "cast-essayage": "cast", "dec-saison": "set", "dec-structure": "set", "dec-croquis": "creer", "dec-style": "creer",
      "ret-finaliser": "finish", "vid-finaliser": "finish",
      "ret-effacer-masque": "retoucher", "vid-omni": "video", "3d-point": "3d", "img-klein": "creer", "son-dialogue": "son",
    };
    for (const [id, shelf] of Object.entries(expected)) assert.equal(shelfOf(card(id)), shelf, id);
  });

  it("splits Fix into a picture row and a shot row", () => {
    for (const id of ["vid-levres", "vid-restyle", "vid-recadrer", "vid-fond-video", "vid-effacer-video"]) assert.equal(fixRowOf(card(id)), "shot", id);
    for (const id of ["ret-modifier", "ret-detourer", "dec-fond", "ret-effacer-masque"]) assert.equal(fixRowOf(card(id)), "picture", id);
    const jobs = jobsOnShelf("retoucher");
    assert.deepEqual(jobs.filter(job => fixRowOf(job) === "shot").map(job => job.id), ["edit-clip", "edit-with-still", "restage-clip", "replace-person"]);
    assert.deepEqual(jobs.filter(job => fixRowOf(job) === "picture").map(job => job.id), ["separate-layers", "edit-with-reference", "relight-reference"]);
  });

  it("leaves unwired tools off every section", () => {
    const unwired = OUTILS.filter(item => item.bientot);
    assert.ok(unwired.length >= 1);
    const shown = new Set(outilsPublics().map(item => item.id));
    for (const item of unwired) assert.equal(shown.has(item.id), false, item.id);
  });

  it("names sections, phases and Fix rows in all four languages, with no Cinema or Story row", () => {
    for (const code of ["en", "fr", "de", "es"]) {
      const clair = JSON.parse(readFileSync(`messages/${code}.json`, "utf8")).clair;
      for (const id of ["all", ...SHELF_ORDER]) {
        assert.equal(typeof clair.fam[id], "string", `${code} ${id}`);
        assert.doesNotMatch(clair.fam[id], /soon|bientôt|bald|pronto/i);
      }
      assert.equal(clair.fam.cinema, undefined, code);
      assert.equal(clair.fam.story, undefined, code);
      for (const phase of PHASES) assert.equal(typeof clair.phase[phase], "string", `${code} ${phase}`);
      for (const row of ["picture", "shot"]) assert.equal(typeof clair.fixRow[row], "string", `${code} ${row}`);
      assert.equal(typeof clair.seeAll, "string");
      const prise = { en: "Shoot", fr: "PRISE", de: "Prise", es: "Prise" } as const;
      const decor = { en: "Set", fr: "DÉCOR", de: "Décor", es: "Décor" } as const;
      assert.equal(clair.path.prise, prise[code as keyof typeof prise]);
      assert.equal(clair.path.decor, decor[code as keyof typeof decor]);
    }
    const en = JSON.parse(readFileSync("messages/en.json", "utf8")).clair;
    assert.deepEqual(SHELF_ORDER.map(id => en.fam[id]), ["Images", "Characters", "Places", "3D", "Shots", "Fix", "Sound", "Finish", "Montage"]);
  });
});
