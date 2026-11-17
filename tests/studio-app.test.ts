import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import manifest from "../src/app/manifest.ts";
import { GUIDE_LINES, nextMoment } from "../src/lib/guide.ts";
import { CATEGORIES, CATEGORY_OF_SECTION } from "../src/lib/outils/categories.ts";
import { HOME_HASH } from "../src/lib/studio-boot.ts";
import { tabFromLocation } from "../src/lib/studio-route.ts";

const read = (path: string) => readFileSync(path, "utf8");
const catalog = read("messages/fr.json");
const appFiles = readdirSync("src/components/app").filter(name => name.endsWith(".tsx")).map(name => `src/components/app/${name}`);

describe("le studio, une app", () => {
  it("opens on Tools, and every retired pipeline word falls back on Tools", () => {
    assert.equal(tabFromLocation("", ""), null);
    // « Créer » is Tools: an old #creer link lands on it, never on Film (CAST).
    assert.equal(tabFromLocation("#creer", ""), "outils");
    assert.equal(tabFromLocation("#créer", ""), "outils");
    for (const word of ["#photos", "#plateau", "#lieu", "#Lieu", "#places", "#finaliser", "#finish", "#look", "#Take", "#sphère", "#fiches", "#lora", "#personnage", "#rôle", "#Former", "#montage", "#edit"]) {
      assert.equal(tabFromLocation(word, ""), "outils", word);
    }
    assert.equal(tabFromLocation("", "?step=prise"), "outils");
    assert.equal(tabFromLocation("#compte", ""), null);
    // The Montage tool is the one live place outside the Tools page.
    assert.equal(tabFromLocation("#outils/montage", ""), "montage");
    assert.match(read("src/app/studio/page.tsx"), /<StudioApp initialTab=\{initialTab\}/);
    assert.match(read("src/app/studio/legacy/page.tsx"), /permanentRedirect\(withSearchParams\("\/studio"/);
    assert.doesNotMatch(read("src/app/studio/page.tsx"), /LegacyStudioRedirect/);
    assert.doesNotMatch(read("src/components/app/studio-app.tsx"), /Tous les outils|Uttu Agent|Mes créations/);
    // A category and an old section id both land on the Tools page, painted by the early home.
    for (const id of [...CATEGORIES, ...Object.keys(CATEGORY_OF_SECTION)]) {
      assert.equal(HOME_HASH.test(`#outils/${id}`), true, id);
      assert.equal(tabFromLocation(`#outils/${id}`, ""), "outils");
    }
    assert.equal(HOME_HASH.test("#outils/tous"), true);
    assert.equal(HOME_HASH.test("#lieu"), false);
    assert.match(read("src/components/landing/legacy-hash.tsx"), /retiredHref/);
  });





  it("installs as an app that opens on the next gesture", () => {
    const app = manifest();
    assert.equal(app.display, "standalone");
    assert.equal(app.start_url, "/studio");
    assert.equal(app.theme_color, "#0F0F11");
    assert.ok(app.icons?.some(icon => icon.purpose === "maskable"));
  });
});
