import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const catalogs = Object.fromEntries(["en", "fr", "de", "es"].map(code => [code, JSON.parse(readFileSync(`messages/${code}.json`, "utf8"))]));
const read = (path: string) => readFileSync(path, "utf8");

describe("home: one universe selector", () => {
  it("names the two cards plainly and says only the models change", () => {
    assert.equal(catalogs.en.doors.cinema.name, "Cinema");
    assert.equal(catalogs.en.doors.anime.name, "Anime");
    assert.equal(catalogs.en.doors.cinema.line, "Same five steps · models tuned for live action");
    assert.equal(catalogs.en.doors.anime.line, "Same five steps · models tuned for animation");
    for (const [code, catalog] of Object.entries(catalogs)) {
      assert.equal(catalog.doors.anime.name, "Anime", code);
      assert.doesNotMatch(JSON.stringify(catalog.doors), /ANIME Studio|\bAAA\b/, code);
      const [cinemaSteps] = catalog.doors.cinema.line.split(" · ");
      const [animeSteps] = catalog.doors.anime.line.split(" · ");
      assert.equal(cinemaSteps, animeSteps, `${code}: both cards promise the same steps`);
    }
  });

  it("quotes the resting line as ≈ X credits estimated in every language", () => {
    const quote = (code: string, credits: string) => {
      const text: string = catalogs[code].barre.about;
      const match = text.match(/^\{credits, select, 1 \{([^}]*)\} other \{(.*)\}\}$/);
      assert.ok(match, `${code}: ${text}`);
      return (credits === "1" ? match[1] : match[2]).replace("{credits}", credits);
    };
    assert.equal(quote("en", "2"), "≈ 2 credits estimated");
    assert.equal(quote("en", "1"), "≈ 1 credit estimated");
    assert.equal(quote("fr", "2"), "≈ 2 crédits estimés");
    assert.equal(quote("de", "2"), "≈ 2 Credits geschätzt");
    assert.equal(quote("es", "2"), "≈ 2 créditos estimados");
  });

  it("keeps the pills off the home and puts the prompt library in the top bar", () => {
    const top = read("src/components/app/top-bar.tsx");
    assert.match(top, /<ShellRow home=\{place === "creer"\} \/>/);
    assert.match(top, /data-studio-guide[^\n]*\n\s*<PromptLibraryLink \/>/);
    const row = read("src/components/app/shell-row.tsx");
    assert.match(row, /\{!home && <div className="u-shell-row"/);
    assert.match(row, /className="u-guide-link u-library-link" data-promptotheque=""/);
    assert.match(row, /from=\$\{encodeURIComponent\(here\)\}/);
    const cards = read("src/components/app/section-switch.tsx");
    assert.match(cards, /aria-pressed=\{active === section\.id\} onClick=\{\(\) => chooseUniverse\(section\.id\)\}/);
  });
});
