import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import sharp from "sharp";
import { STUDIO_SECTIONS } from "../src/lib/studio-sections.ts";

// The universe cards fill half the board (full width on phones): each picture ships at the widths its srcset claims.
const source = readFileSync("src/components/app/section-switch.tsx", "utf8");

test("universe cards: every srcset width is a real file of that width, AVIF lighter than WebP", async () => {
  for (const { id } of STUDIO_SECTIONS) {
    const base = (source.match(new RegExp(`${id}: "([^"]+)"`)) ?? [])[1];
    assert.ok(base, `CARD_IMAGE.${id}`);
    const files = { [`${base}-960.avif`]: 960, [`${base}-1280.avif`]: 1280, [`${base}-960.webp`]: 960, [`${base}.webp`]: 1280 };
    for (const [file, width] of Object.entries(files)) assert.equal((await sharp(`public${file}`).metadata()).width, width, file);
    for (const w of ["-960", ""]) assert.ok(statSync(`public${base}${w === "" ? "-1280" : w}.avif`).size < statSync(`public${base}${w}.webp`).size, `${base}${w}`);
  }
  assert.match(source, /loading=\{index === 0 \? "eager" : "lazy"\}/);
});
