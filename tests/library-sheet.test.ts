import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the top-bar link opens the library over the studio, Framing first, and stays hidden on Shoot", () => {
  const row = read("src/components/app/shell-row.tsx");
  assert.match(row, /data-library-sheet=""/);
  assert.match(row, /data-library-sheet-full=""/);
  assert.match(row, /<PromptLibrary section=\{section\} \/>/, "the sheet copies a prompt: no composer to fill");
  const panel = read("src/components/sections/prompt-library.tsx");
  assert.match(panel, /useState<GlossaryCategory>\("framing"\)/);
  assert.match(panel, /LibraryCategoryTabs/);
  assert.match(read("src/lib/sections/prompt-filters.ts"), /"framing", "cinema", "anime"/);
  assert.match(read("src/components/app/app.css"), /\.u-app\[data-studio="prise"\] \.u-library-link \{ display: none; \}/);
});
