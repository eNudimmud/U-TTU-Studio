import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STORYBOARD_CLOSED, storyweaveHref } from "../src/app/storyboard/closed.ts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const catalog = (locale: string) => JSON.parse(readFileSync(new URL(`../messages/storyboard/${locale}.json`, import.meta.url), "utf8")) as {
  storyboard: { entry: Record<string, string> };
  storyweave: { alpha: string };
};

test("the studio Story tab mounts a door to /storyboard, not the StoryWeave board", () => {
  const home = read("src/components/app/studio-entry.tsx");
  assert.match(home, /StoryboardEntry/);
  assert.doesNotMatch(home, /StoryboardPage|HomeWeave|data-home-weave/);
  assert.doesNotMatch(home, /PictureShelf|HomeBands|data-picture-shelf|data-home-ragdollz|data-home-gaming/);
  assert.match(home, /data-entry-link/);
  assert.match(home, /data-universes/);
  assert.match(home, /<ToolsPage category=\{category\} \/>/);
  const app = read("src/components/app/studio-app.tsx");
  assert.doesNotMatch(app, /StoryboardPage|data-home-weave/);
  assert.match(app, /sheet === "connect" && <ConnectSheet/);
  assert.match(app, /sheet === "credits" && <CreditSheet/);
  assert.doesNotMatch(app, /!storyHome && <(?:ConnectSheet|CreditSheet)/);
  const css = read("src/components/app/home-2027.css");
  assert.doesNotMatch(css, /u-home-weave/);
  assert.match(css, /\[data-storyboard-entry\]/);
});

test("the door reuses existing EN/FR/DE/ES copy and a 44 px gold action", () => {
  const entry = read("src/components/storyboard/storyboard-entry.tsx");
  assert.match(entry, /storyweaveHref/);
  assert.match(entry, /className="u-primary"/);
  assert.match(entry, /data-storyboard-entry/);
  assert.match(entry, /storyboard\.entry\.(title|lead|open)/);
  assert.equal(STORYBOARD_CLOSED, false);
  assert.equal(storyweaveHref(), "/storyboard");
  const en = catalog("en");
  assert.equal(en.storyboard.entry.title, "Storyboard");
  assert.equal(en.storyboard.entry.open, "Open the storyboards");
  assert.equal(en.storyweave.alpha, "Alpha");
  for (const locale of ["en", "fr", "de", "es"] as const) {
    const messages = catalog(locale);
    for (const key of ["title", "lead", "open", "soon", "soonLead", "soonOpen"] as const) {
      const value = messages.storyboard.entry[key];
      assert.equal(typeof value, "string", `${locale} entry.${key}`);
      assert.ok(value.trim().length > 0, `${locale} entry.${key}`);
    }
    assert.equal(typeof messages.storyweave.alpha, "string");
    assert.ok(messages.storyweave.alpha.trim().length > 0, `${locale} alpha`);
  }
});
