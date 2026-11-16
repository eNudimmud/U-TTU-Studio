import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the Story tab no longer repeats the Tools catalogue shelf or the RagDollz and Gaming bands", () => {
  const home = read("src/components/app/studio-entry.tsx");
  assert.match(home, /StoryboardEntry/);
  assert.match(home, /data-entry-link/);
  assert.match(home, /data-universes/);
  assert.doesNotMatch(home, /function PictureShelf|function HomeBands|data-picture-shelf|data-home-ragdollz|data-home-gaming|data-home-pair/);
  assert.match(home, /function HomeTools/);
  assert.match(home, /function GamingShelf/);
  assert.match(home, /data-outils-section/);
  const hub = read("src/components/app/outils-hub.tsx");
  assert.match(hub, /tool === "gaming"/);
  assert.match(hub, /isFamille\(tool\)/);
  const css = read("src/components/app/home-2027.css");
  assert.doesNotMatch(css, /u-picture-shelf|u-home-pair|u-home-band/);
  const thumbs = read("src/components/app/card-thumb.tsx");
  assert.doesNotMatch(thumbs, /BandStill/);
});
