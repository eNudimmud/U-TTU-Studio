import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { composeCreation, readCameraSlot } from "../src/lib/creation/style-slot.ts";
import { FRAMING_CARDS, FRAMING_PRESERVE, framingCameraLine, framingInstruction } from "../src/lib/sections/framing.ts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the camera slot is appended after the sentence and never replaces it", () => {
  assert.equal(composeCreation("A kite over the harbour", "", "Low-angle shot."), "A kite over the harbour\n\nLow-angle shot.");
  assert.equal(composeCreation("A kite", "Muted palette.", "Low-angle shot."), "A kite\n\nLow-angle shot.\n\nMuted palette.");
  assert.equal(composeCreation("A kite", "Muted palette."), "A kite\n\nMuted palette.");
  assert.equal(composeCreation("", "", "Low-angle shot."), "Low-angle shot.");
  assert.equal(composeCreation("A kite. Low-angle shot.", "", "Low-angle shot."), "A kite. Low-angle shot.");
});

test("only a well-formed camera pick reaches the bar", () => {
  assert.deepEqual(readCameraSlot({ name: "Dutch angle", text: "Tilted.", mode: "video" }), { name: "Dutch angle", text: "Tilted.", mode: "video" });
  assert.equal(readCameraSlot({ name: "x", text: "  " }), null);
  assert.equal(readCameraSlot("Tilted."), null);
  assert.equal(readCameraSlot({ name: "x", text: "y", mode: "other" })?.mode, "image");
});

test("the bar gets the camera words only; copy keeps the reusable line", () => {
  for (const card of FRAMING_CARDS) {
    const line = framingCameraLine(card);
    assert.ok(line.length > 10, card.id);
    assert.ok(!line.includes(FRAMING_PRESERVE), card.id);
    assert.ok(framingInstruction(card).startsWith(line), card.id);
  }
});

test("the top-bar link opens the library over the studio, Framing first, and stays hidden on Shoot", () => {
  const row = read("src/components/app/shell-row.tsx");
  assert.match(row, /data-library-sheet=""/);
  assert.match(row, /data-library-sheet-full=""/);
  assert.match(row, /target="bar"/);
  const panel = read("src/components/sections/prompt-library.tsx");
  assert.match(panel, /useState<GlossaryCategory>\("framing"\)/);
  assert.match(panel, /LibraryCategoryTabs/);
  assert.match(read("src/lib/sections/prompt-filters.ts"), /"framing", "cinema", "anime"/);
  assert.match(read("src/components/app/app.css"), /\.u-app\[data-studio="prise"\] \.u-library-link \{ display: none; \}/);
});
