import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const catalogs = Object.fromEntries(["en", "fr", "de", "es"].map(code => [code, JSON.parse(readFileSync(`messages/${code}.json`, "utf8"))]));
const read = (path: string) => readFileSync(path, "utf8");

describe("home: one universe selector", () => {
  it("names the two universes and the models each one selects", () => {
    assert.equal(catalogs.en.doors.cinema.name, "CINEMA");
    assert.equal(catalogs.en.doors.anime.name, "ANIME");
    assert.match(catalogs.en.doors.cinema.line, /Klein, Qwen, LTX, MiniMax H3, SeedVR2/);
    assert.match(catalogs.en.doors.anime.line, /Krea 2 Turbo/);
    assert.match(catalogs.en.doors.anime.line, /LTX-2\.5/);
    assert.doesNotMatch(catalogs.en.doors.cinema.line, /LTX-2\.5/);
    const cinema = { en: "CINEMA", fr: "Cinéma", de: "Kino", es: "Cine" } as const;
    const anime = { en: "ANIME", fr: "Anime", de: "Anime", es: "Anime" } as const;
    for (const [code, catalog] of Object.entries(catalogs)) {
      const locale = code as keyof typeof cinema;
      assert.equal(catalog.doors.cinema.name, cinema[locale], code);
      assert.equal(catalog.doors.anime.name, anime[locale], code);
      assert.match(catalog.clair.universesLead, /engine|moteur|Modell|modelo|motor/i, code);
      assert.doesNotMatch(JSON.stringify(catalog.doors), /ANIME Studio|\bAAA\b/, code);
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
    assert.match(cards, /aria-pressed=\{universeChosen\(section\.id, picked, active\)\} onClick=\{\(\) => void enterUniverse\(section\.id\)\}/);
  });

  it("keeps one rhythm and keeps fields above the phone create bar", () => {
    const css = read("src/components/app/app.css");
    assert.match(css, /@media \(max-width: 700px\) \{\n  \.u-home-board \{ padding-bottom: 0; \}/);
    assert.match(css, /\.u-desk \{ padding-bottom: calc\(var\(--u-create-reserve, 150px\) \+ 16px\); \}/);
    assert.match(css, /margin-right: var\(--u-top-reach, 276px\); padding-right: 8px;/);
    assert.match(read("src/components/app/studio-app.tsx"), /\.u-montage-bar, \.u-desk \.u-create-bar"/);
    assert.match(read("src/components/app/studio-nav.tsx"), /--u-top-reach/);
  });
});
