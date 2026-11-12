import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const read = (path: string) => readFileSync(path, "utf8");

describe("le rail et le dossier", () => {
  it("liste les projets du coffre dans le rail, sans y déplacer le lien, l’export ni l’import", () => {
    const nav = read("src/components/app/studio-nav.tsx");
    const rail = nav.slice(nav.indexOf("function StudioProjectRail"), nav.indexOf("export function StudioRail"));
    assert.match(rail, /data-rail-projects/);
    assert.match(rail, /studio\.projects/);
    assert.match(rail, /selectProject/);
    assert.match(rail, /data-rail-project=\{project\.slug\}/);
    assert.doesNotMatch(rail, /linkFolder|exportCoffre|importCoffre|importFiles|sections\/model/);
    assert.doesNotMatch(nav, /from "@\/lib\/sections\/model"/);
    assert.match(read("src/components/app/top-bar.tsx"), /<StudioProjectRail \/>/);
  });

  it("laisse Relier Obsidian, exporter et importer sur /mon-studio, avec la même limite", () => {
    const page = read("src/components/app/atelier-page.tsx");
    assert.match(page, /id="coffre"/);
    assert.match(page, /linkFolder\(\)/);
    assert.match(page, /exportCoffre\(\)/);
    assert.match(page, /importCoffre\(file\)/);
    assert.match(page, /importFiles\(files\)/);
    assert.match(page, /folderMode !== "unsupported"/);
    assert.match(page, /disabled aria-describedby="u-why-lien"/);
    assert.match(read("src/lib/coffre/link.ts"), /showDirectoryPicker/);
    assert.doesNotMatch(read("src/components/app/studio-nav.tsx"), /showDirectoryPicker/);
  });
});
