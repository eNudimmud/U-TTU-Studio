import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { OUTILS, outilsPublics, outilEtat } from "../src/lib/outils/catalogue.ts";
import { groupByShelf, SHELF_ORDER, shelfOf } from "../src/lib/outils/shelves.ts";

describe("home shelves", () => {
  it("keeps six shelves and sends every ready tool to exactly one of them", () => {
    assert.deepEqual([...SHELF_ORDER], ["creer", "retoucher", "video", "son", "3d", "montage"]);
    const ready = outilsPublics();
    const groups = groupByShelf(ready);
    const placed = SHELF_ORDER.flatMap(id => groups[id]);
    assert.equal(placed.length, ready.length);
    for (const id of ["mont-titre", "vid-effacer-video", "vid-fond-video", "vid-vert", "vid-fond-remplacer"]) {
      assert.equal(shelfOf(outilsPublics().find(item => item.id === id)!), "montage", id);
    }
    assert.equal(shelfOf(outilsPublics().find(item => item.id === "ret-effacer-masque")!), "retoucher");
    assert.equal(shelfOf(outilsPublics().find(item => item.id === "vid-omni")!), "video");
    assert.equal(shelfOf(outilsPublics().find(item => item.id === "3d-point")!), "3d");
    const ids = new Set(placed.map(item => item.id));
    for (const item of ready) {
      assert.equal(ids.has(item.id), true, item.id);
      assert.equal(groups[shelfOf(item)].some(card => card.id === item.id), true);
      assert.equal(outilEtat(item).kind, "pret");
      assert.equal(item.bientot, undefined);
    }
  });

  it("leaves unwired tools off every shelf", () => {
    const unwired = OUTILS.filter(item => item.bientot);
    assert.ok(unwired.length >= 1);
    const shown = new Set(outilsPublics().map(item => item.id));
    for (const item of unwired) assert.equal(shown.has(item.id), false, item.id);
  });

  it("names the shelves in all four languages and does not invent a Soon tile", () => {
    for (const code of ["en", "fr", "de", "es"]) {
      const clair = JSON.parse(readFileSync(`messages/${code}.json`, "utf8")).clair;
      for (const id of ["all", "creer", "retoucher", "video", "son", "3d", "montage", "cast", "set", "finish", "cinema", "story"]) {
        assert.equal(typeof clair.fam[id], "string", `${code} ${id}`);
        assert.doesNotMatch(clair.fam[id], /soon|bientôt|bald|pronto/i);
      }
      assert.equal(typeof clair.seeAll, "string");
      const prise = { en: "Shoot", fr: "PRISE", de: "Prise", es: "Prise" } as const;
      const decor = { en: "Set", fr: "DÉCOR", de: "Décor", es: "Décor" } as const;
      assert.equal(clair.path.prise, prise[code as keyof typeof prise]);
      assert.equal(clair.path.decor, decor[code as keyof typeof decor]);
    }
  });
});
