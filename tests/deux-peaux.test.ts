import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { REALESRGAN_ANIME, WAN_I2V_TEMPLATE } from "../src/lib/look/graphs.ts";
import { lookAnime } from "../src/lib/look/model.ts";
import { consulterLook, resolveLook } from "../src/lib/look/resolve.ts";

const app = readFileSync(new URL("../src/components/app/studio-app.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const home = readFileSync(new URL("../src/components/app/app.css", import.meta.url), "utf8");

describe("two skins, one studio", () => {
  it("puts the universe on the same shell", () => {
    assert.match(app, /data-universe=\{universe\}/);
    assert.match(css, /\.u-app\[data-universe="anime"\]/);
    assert.match(css, /--bg: #0c0a08/);
    assert.match(css, /--bg: #f4efe4/);
    assert.match(css, /--accent: #c43737/);
    assert.match(css, /--canvas: #12110f/);
    assert.match(css, /--canvas: #18140f/);
    assert.match(css, /--canvas: #e7e0d2/);
    assert.match(css, /radial-gradient\(rgba\(255, 214, 160/);
    assert.match(home, /\.u-app\[data-universe="anime"\] \.brand-mark \{ filter: brightness\(0\)/);
    assert.match(home, /\.u-chain\.u-steps \.u-step \{\s*border: 1px solid #1c1814;/);
    assert.doesNotMatch(css, /background-image:\s*url\(/);
    assert.match(home, /\.u-app::before \{[^}]*background-image: none/);
    assert.match(home, /\.u-prompt-card > \.u-prompt-card-go \{[^}]*opacity: 1/);
    assert.doesNotMatch(home, /repeating-conic-gradient/);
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
