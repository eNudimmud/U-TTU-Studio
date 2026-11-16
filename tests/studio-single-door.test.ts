import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { LANDING } from "../src/lib/landing/page-copy.ts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the Cinema/Anime rooms stay on the Story tab only, and the landing keeps one studio door", () => {
  const home = read("src/components/app/studio-entry.tsx");
  assert.match(home, /woven \? <section className="u-universes"/);
  assert.doesNotMatch(home, /family === "gaming" \? null : <section className="u-universes"/);
  assert.match(home, /SectionSwitch/);

  const landing = read("src/components/landing/home.tsx");
  assert.match(landing, /id="looks"/);
  assert.match(landing, /data-looks-studio=""/);
  assert.match(landing, /t\("landing\.enter"\)/);
  assert.doesNotMatch(landing, /data-look="cinema"|data-look="anime"|copy\.cinemaHref|copy\.animeHref/);

  const css = read("src/components/landing/landing.css");
  assert.doesNotMatch(css, /\.ln-pair/);

  const copySource = read("src/lib/landing/page-copy.ts");
  assert.doesNotMatch(copySource, /cinemaHref|animeHref|cinemaGo|animeGo|cinemaImage|animeImage/);
  for (const lang of ["en", "fr", "de", "es"] as const) {
    assert.match(LANDING[lang].looksLead, /studio|estudio|Studio/, lang);
  }

  const anime = read("src/app/anime/page.tsx");
  assert.match(anime, /permanentRedirect/);
  assert.match(anime, /studioHome\("anime"/);
});
