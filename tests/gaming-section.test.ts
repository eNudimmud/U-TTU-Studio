import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { GAMING_GROUPS, GAMING_WORKFLOWS } from "../src/lib/gaming/catalog.ts";
import { gamingPriceLine, gamingQuote } from "../src/lib/gaming/price.ts";
import { sliceGrid } from "../src/lib/gaming/sheet.ts";
import type { WorkflowManifest } from "../src/lib/gaming/types.ts";
import { crc32, zipStored } from "../src/lib/gaming/zip.ts";
import { TEMPLATES_OFFICIELS } from "../src/lib/workflows/registre.ts";

const LOCALES = ["en", "fr", "de", "es"] as const;
const FRENCH = /[éèêàùçœ«»]|\b(?:le|la|les|une|des|du|avec|pour|dans|ton|tes|vous|crédits?|prises?|décors?|montage|lieux?|personnages?|gratuit|outils|aucun|rien|déjà|tourner|finaliser)\b/i;
const BANNED = /Mira|\bAAA\b|\bfal\b/i;

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (value && typeof value === "object") for (const item of Object.values(value)) strings(item, out);
  return out;
}

describe("gaming section", () => {
  it("lists ten workflows, credits first, with one subscription tool last", () => {
    assert.equal(GAMING_WORKFLOWS.length, 10);
    const ids = GAMING_WORKFLOWS.map(tool => tool.id);
    assert.deepEqual(new Set(ids).size, 10);
    assert.deepEqual(new Set(GAMING_WORKFLOWS.map(tool => tool.template)).size, 10);
    const rank = { partner: 0, mixed: 1, gpu: 2 };
    const ranks = GAMING_WORKFLOWS.map(tool => rank[tool.billing]);
    assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b));
    assert.equal(GAMING_WORKFLOWS.filter(tool => tool.billing === "gpu").map(tool => tool.id).join(), "hdr-skybox");
    assert.equal(GAMING_WORKFLOWS.find(tool => tool.id === "sprite-sheet-animated")?.billing, "mixed");
    assert.deepEqual(GAMING_WORKFLOWS.find(tool => tool.id === "sprite-sheet-animated")?.localCpu, ["BiRefNet"]);
  });

  it("matches the folder, the contract id rule, and stays off the old template list", () => {
    const folders = readdirSync(new URL("../src/workflows/gaming", import.meta.url)).sort();
    assert.deepEqual(folders, GAMING_WORKFLOWS.map(tool => tool.id).sort());
    const known = new Set<string>(TEMPLATES_OFFICIELS);
    for (const tool of GAMING_WORKFLOWS) {
      assert.match(tool.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      assert.equal(tool.schema, 1);
      assert.equal(tool.group, "gaming");
      assert.equal(tool.placement.surface, "quick");
      assert.equal(tool.thumbnail, "/workflows/placeholder.svg");
      assert.equal(tool.thumbnailPlaceholder, true);
      assert.equal(known.has(tool.template), false, tool.template);
      for (const locale of LOCALES) {
        assert.ok(tool.title[locale] && tool.line[locale]);
        for (const input of tool.inputs) assert.ok(input.label[locale]);
      }
    }
  });

  it("prices credits tools with the shared phrase and hides a figure on the subscription tool", () => {
    const sprite = GAMING_WORKFLOWS.find(tool => tool.id === "sprite-sheet")!;
    assert.equal(gamingPriceLine(sprite, "en"), "≈ 34 credits estimated per image");
    const mesh = GAMING_WORKFLOWS.find(tool => tool.id === "hunyuan-retopo-uv")!;
    assert.equal(gamingPriceLine(mesh, "en"), "≈ 253 credits estimated");
    const sky = GAMING_WORKFLOWS.find(tool => tool.id === "hdr-skybox")!;
    assert.equal(gamingQuote(sky), null);
    assert.equal(gamingPriceLine(sky, "en"), null);
    const photo = GAMING_WORKFLOWS.find(tool => tool.id === "patina-material-image")!;
    assert.equal(gamingPriceLine(photo, "en"), null);
    assert.equal(photo.billing, "partner");
  });

  it("covers the game-asset groups and keeps English copy free of leftovers", () => {
    const covered = new Set(GAMING_GROUPS.flatMap(group => group.tools));
    assert.deepEqual([...covered].sort(), GAMING_WORKFLOWS.map(tool => tool.id).sort());
    assert.ok(GAMING_GROUPS.some(group => group.id === "turnaround" && group.tools.length === 0));
    const en = JSON.parse(readFileSync(new URL("../messages/en.json", import.meta.url), "utf8")) as { gaming: unknown };
    for (const text of [...strings(en.gaming), ...GAMING_WORKFLOWS.flatMap(tool => [tool.title.en, tool.line.en, ...tool.inputs.map(input => input.label.en)])]) {
      assert.doesNotMatch(text, FRENCH, text);
      assert.doesNotMatch(text, BANNED, text);
    }
    const blob = JSON.stringify(GAMING_WORKFLOWS satisfies readonly WorkflowManifest[]);
    assert.doesNotMatch(blob, BANNED);
  });

  it("slices a sheet into even frames and packs those frames in a stored zip", () => {
    const grid = sliceGrid(128, 64, 4, 2);
    assert.equal(grid.rects.length, 8);
    assert.deepEqual(grid.rects[0], { x: 0, y: 0, w: 32, h: 32 });
    assert.deepEqual(grid.rects[7], { x: 96, y: 32, w: 32, h: 32 });
    assert.equal(sliceGrid(0, 10, 2, 2).rects.length, 0);
    const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3]);
    const zip = zipStored([{ name: "frame-01.png", data: png }]);
    assert.equal(zip[0], 0x50);
    assert.equal(zip[1], 0x4b);
    const nameAt = 30;
    assert.equal(new TextDecoder().decode(zip.slice(nameAt, nameAt + "frame-01.png".length)), "frame-01.png");
    assert.deepEqual(zip.slice(nameAt + "frame-01.png".length, nameAt + "frame-01.png".length + png.length), png);
    assert.equal(new DataView(zip.buffer).getUint32(14, true), crc32(png));
  });
});
