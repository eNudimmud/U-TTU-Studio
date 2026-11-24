import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { simulateComfy } from "./helpers/simulate-comfy";

const FR = "Nora: Tu as entendu ? Il y a quelqu'un dans l'escalier...\nMax: Reste derrière moi, et pas un bruit.\nNora: Je ne vais nulle part sans toi !";
const SHOUT = "On a gagné !";
const AMBIENCE = "Stade plein, applaudissements, sifflets";

function wav(): Buffer {
  const samples = 4410;
  const data = samples * 2;
  const buffer = Buffer.alloc(44 + data);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + data, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(22050, 24);
  buffer.writeUInt32LE(44100, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(data, 40);
  return buffer;
}

async function mockRouter(page: Page) {
  const bodies: { url: string; body: Record<string, unknown> }[] = [];
  let n = 0;
  await page.route(/\/api\/router\/v2\/models\/elevenlabs\/eleven_(?:v4|sfx_v2)(?:\?|$)/, route => {
    const body = route.request().postDataJSON() as Record<string, unknown>;
    bodies.push({ url: route.request().url(), body });
    n += 1;
    return route.fulfill({
      status: 200,
      contentType: "audio/wav",
      headers: { "x-comfy-credits-used": "0.50", "x-uttu-generation-id": `son-${n}` },
      body: wav(),
    });
  });
  return bodies;
}

async function noOverflow(page: Page) {
  const box = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(box.scroll).toBeLessThanOrEqual(box.client + 1);
}

test("dialogue : voix, prises, prix, choix, assemblage", async ({ page }) => {
  await simulateComfy(page);
  const bodies = await mockRouter(page);
  await page.goto("/studio/legacy#outils/son-dialogue");
  const panel = page.locator("[data-tool-panel=son-dialogue]");
  await expect(panel).toBeVisible();
  await expect(panel.locator("[data-tool-step=consigne]")).toBeVisible();
  await expect(panel.locator("[data-tool-step=prises]")).toBeVisible();
  await panel.locator("textarea").fill(FR);
  await expect(panel.locator("[data-voix-rang]")).toHaveCount(2);
  const change = panel.locator("[data-voix-change]").first();
  expect((await change.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await change.click();
  const sheet = page.locator("[data-voix-sheet]");
  await expect(sheet).toBeVisible();
  await expect(sheet.locator("[data-voix-option]")).toHaveCount(21);
  const radio = sheet.locator("[data-voix-id]").first();
  expect((await radio.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expect(sheet.locator("[data-voix-play]")).toHaveCount(0);
  await sheet.locator("[data-voix-close]").click();
  await expect(sheet).toHaveCount(0);
  const go = panel.locator("[data-tool-go]");
  const before = await go.innerText();
  await panel.locator('[data-take="2"]').click();
  await expect(go).not.toHaveText(before);
  expect((await panel.locator('[data-take="2"]').boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await noOverflow(page);
  await go.click();
  await panel.locator("[data-tool-confirm]").click();
  await expect(page.locator("[data-prises=ligne]")).toBeVisible({ timeout: 60_000 });
  expect(bodies.filter(item => item.url.includes("eleven_v4"))).toHaveLength(6);
  for (const item of bodies) {
    expect(JSON.stringify(item.body)).not.toContain("model_provider");
    expect(JSON.stringify(item.body)).not.toContain("\"model\"");
  }
  const seeds = bodies.map(item => item.body.seed);
  expect(new Set(seeds).size).toBe(6);
  await page.locator("[data-assemble]").click();
  await expect(page.locator("[data-prises]")).toHaveCount(0, { timeout: 60_000 });
  await expect(page.locator("[data-tool-result=audio] audio:not([data-prise-src])")).toBeVisible();
});

test("foule : la carte, le devis, quatre voix et trois lits", async ({ page }) => {
  await simulateComfy(page);
  const bodies = await mockRouter(page);
  await page.goto("/studio/legacy#outils/son-foule");
  const panel = page.locator("[data-tool-panel=son-foule]");
  await expect(panel).toBeVisible();
  const go = panel.locator("[data-tool-go]");
  await expect(go).toContainText("7,38");
  await panel.locator("input").fill(SHOUT);
  await expect(go).toContainText("9,54");
  await panel.locator("textarea").fill(AMBIENCE);
  await panel.locator('[data-crowd-seconds="10"]').click();
  await expect(go).toContainText("16,92");
  await panel.locator('[data-crowd-seconds="5"]').click();
  expect((await panel.locator('[data-crowd-voices="4"]').boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await noOverflow(page);
  await go.click();
  await expect(panel.locator("[data-tool-ask]")).toBeVisible();
  await panel.locator("[data-tool-confirm]").click();
  await expect(page.locator("[data-tool-result=audio] audio")).toBeVisible({ timeout: 60_000 });
  expect(bodies.filter(item => item.url.includes("eleven_v4"))).toHaveLength(4);
  expect(bodies.filter(item => item.url.includes("eleven_sfx_v2"))).toHaveLength(3);
  for (const item of bodies) expect(JSON.stringify(item.body)).not.toContain("model_provider");
});

test("DE et ES : les chaînes longues ne débordent pas", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "les deux largeurs sont réglées dans le test");
  test.setTimeout(120_000);
  await simulateComfy(page);
  for (const locale of ["de", "es"] as const) {
    await page.context().addCookies([{ name: "u-ttu-locale", value: locale, url: "http://127.0.0.1:3000" }]);
    await page.addInitScript(value => localStorage.setItem("u-ttu-locale", value), locale);
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
      await page.goto("/studio/legacy#outils/son-dialogue");
      const panel = page.locator("[data-tool-panel=son-dialogue]");
      await expect(panel).toBeVisible();
      await panel.locator("textarea").fill(FR);
      await panel.locator('[data-take="2"]').click();
      await panel.locator("[data-take-mode=dialogue]").click();
      await noOverflow(page);
      await panel.locator("[data-voix-change]").first().click();
      await expect(page.locator("[data-voix-sheet]")).toBeVisible();
      await noOverflow(page);
      await page.locator("[data-voix-close]").click();
      await page.goto("/studio/legacy#outils/son-foule");
      const crowd = page.locator("[data-tool-panel=son-foule]");
      await crowd.locator("input").fill(SHOUT);
      await crowd.locator("textarea").fill(AMBIENCE);
      await noOverflow(page);
    }
  }
});

test("écrans EN et FR, 1280 et 390", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "les captures sont prises une fois, aux deux largeurs");
  test.setTimeout(180_000);
  mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await simulateComfy(page);
  await mockRouter(page);
  const shots: { locale: "en" | "fr"; width: number; name: string; path: string }[] = [];
  for (const locale of ["fr", "en"] as const) {
    await page.context().addCookies([{ name: "u-ttu-locale", value: locale, url: "http://127.0.0.1:3000" }]);
    await page.addInitScript(value => localStorage.setItem("u-ttu-locale", value), locale);
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
      const tag = `${locale}-${width}`;
      await page.goto("/studio/legacy#outils/son-dialogue");
      const panel = page.locator("[data-tool-panel=son-dialogue]");
      await expect(panel).toBeVisible();
      await panel.locator("textarea").fill(FR);
      await panel.locator('[data-take="2"]').click();
      await noOverflow(page);
      const dialogue = `/opt/cursor/artifacts/son-lot2-dialogue-${tag}.png`;
      await page.screenshot({ path: dialogue });
      shots.push({ locale, width, name: "dialogue", path: dialogue });
      await panel.locator("[data-tool-go]").scrollIntoViewIfNeeded();
      const dialogueBas = `/opt/cursor/artifacts/son-lot2-dialogue-bas-${tag}.png`;
      await page.screenshot({ path: dialogueBas });
      shots.push({ locale, width, name: "dialogue-bas", path: dialogueBas });
      await panel.locator("[data-voix-change]").first().scrollIntoViewIfNeeded();
      await panel.locator("[data-voix-change]").first().click();
      await expect(page.locator("[data-voix-sheet]")).toBeVisible();
      await noOverflow(page);
      const sheet = `/opt/cursor/artifacts/son-lot2-voix-${tag}.png`;
      await page.screenshot({ path: sheet });
      shots.push({ locale, width, name: "voix", path: sheet });
      await page.locator("[data-voix-close]").click();
      await panel.locator("[data-tool-go]").click();
      await panel.locator("[data-tool-confirm]").click();
      await expect(page.locator("[data-prises=ligne]")).toBeVisible({ timeout: 60_000 });
      await noOverflow(page);
      const pick = `/opt/cursor/artifacts/son-lot2-prises-${tag}.png`;
      await page.screenshot({ path: pick });
      shots.push({ locale, width, name: "prises", path: pick });
      await page.locator("[data-assemble]").scrollIntoViewIfNeeded();
      const pickBas = `/opt/cursor/artifacts/son-lot2-prises-bas-${tag}.png`;
      await page.screenshot({ path: pickBas });
      shots.push({ locale, width, name: "prises-bas", path: pickBas });
      await page.goto("/studio/legacy#outils/son-voix");
      await expect(page.locator("[data-tool-panel=son-voix-ouverte] [data-voix-rang]")).toBeVisible();
      await noOverflow(page);
      const voice = `/opt/cursor/artifacts/son-lot2-voix-texte-${tag}.png`;
      await page.screenshot({ path: voice });
      shots.push({ locale, width, name: "voix-texte", path: voice });
      await page.goto("/studio/legacy#outils/son-foule");
      const crowd = page.locator("[data-tool-panel=son-foule]");
      await crowd.locator("input").fill(SHOUT);
      await crowd.locator("textarea").fill(AMBIENCE);
      await noOverflow(page);
      const foule = `/opt/cursor/artifacts/son-lot2-foule-${tag}.png`;
      await page.screenshot({ path: foule });
      shots.push({ locale, width, name: "foule", path: foule });
      await crowd.locator("[data-tool-go]").scrollIntoViewIfNeeded();
      const fouleBas = `/opt/cursor/artifacts/son-lot2-foule-bas-${tag}.png`;
      await page.screenshot({ path: fouleBas });
      shots.push({ locale, width, name: "foule-bas", path: fouleBas });
    }
  }
  expect(shots).toHaveLength(32);
});
