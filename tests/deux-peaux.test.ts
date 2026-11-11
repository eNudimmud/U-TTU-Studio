import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { REALESRGAN_ANIME, WAN_I2V_TEMPLATE } from "../src/lib/look/graphs.ts";
import { lookAnime } from "../src/lib/look/model.ts";
import { consulterLook, resolveLook } from "../src/lib/look/resolve.ts";

const app = readFileSync(new URL("../src/components/app/studio-app.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const home = readFileSync(new URL("../src/components/app/app.css", import.meta.url), "utf8");
const glossary = readFileSync(new URL("../src/components/glossary/glossary.css", import.meta.url), "utf8");

/* Tokens of the studio at f54a8cd, the base of this branch. Cinema must keep them. */
const CINEMA = {
  "--bg": "#0f0f11",
  "--surface": "#17171a",
  "--surface-2": "#1f1f23",
  "--surface-3": "#26262b",
  "--line": "#26262b",
  "--line-strong": "#3a3a41",
  "--control": "#6a6a74",
  "--fg": "#ededf0",
  "--fg-2": "#a0a0ab",
  "--accent": "#c9a75b",
  "--accent-hover": "#d6b66e",
  "--on-accent": "#17130a",
  "--link": "var(--accent)",
} as const;

describe("two skins, one studio", () => {
  it("keeps cinema on the base tokens and paints only anime", () => {
    const root = css.slice(css.indexOf(":root {"), css.indexOf("/* Anime"));
    for (const [name, value] of Object.entries(CINEMA)) {
      assert.match(root, new RegExp(`${name}: ${value.replace(/[()]/g, "\\$&")}`));
    }
    assert.doesNotMatch(root, /--canvas:/);
    assert.doesNotMatch(`${css}\n${home}\n${glossary}`, /data-universe="cinema"/);
    assert.match(app, /data-universe=\{universe\}/);
    assert.match(css, /\.u-app\[data-universe="anime"\]/);
    assert.match(css, /--bg: #f4efe4/);
    assert.match(css, /--accent: #c43737/);
    assert.match(css, /--line-strong: #1c1814/);
    assert.doesNotMatch(css, /background-image:\s*url\(/);
    assert.doesNotMatch(home, /2px 2px 0/);
    assert.match(home, /\.u-prompt-card > \.u-prompt-card-go \{[^}]*opacity: 1/);
    assert.match(css, /--radius-panel: 20px/);
    assert.match(css, /--radius-card: 14px/);
    assert.match(css, /--radius-nested: 10px/);
    assert.match(home, /\.u-home-glass \{[^}]*padding: 16px/);
    assert.match(home, /button\.u-section-door\.u-universe-card\[aria-pressed="true"\] \{[^}]*border: 1px solid var\(--accent\)/);
    assert.doesNotMatch(home, /\.u-app\[data-universe="anime"\] \.u-home-glass \{[^}]*padding-bottom: 8px/);
    assert.match(home, /\.u-chain\.u-steps \.u-step \{[^}]*min-height: 44px/);
  });

  it("keeps each skin on its own models", () => {
    assert.equal(resolveLook(null), null);
    assert.equal(consulterLook("suite-finaliser-video", null).changed, false);
    assert.equal(consulterLook("prise-plan", null).changed, false);
    const anime = resolveLook(lookAnime())!;
    assert.equal(anime.stages.acting.template, WAN_I2V_TEMPLATE);
    assert.equal(anime.stages.finish.slots.model_name, REALESRGAN_ANIME);
    assert.notEqual(anime.stages.acting.template, "video_ltx2_5_i2v");
    assert.equal(consulterLook("suite-finaliser-video", lookAnime()).template, anime.stages.finish.template);
  });
});
