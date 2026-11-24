import { expect, test } from "@playwright/test";

const GUIDE5 = "e2e/fixtures/guide-5s.mp4";
const GUIDE10 = "e2e/fixtures/guide-10s.mp4";
const MUSIC = "e2e/fixtures/music.wav";

test("the blockout price uses the guide length and never the router maximum", async ({ page }, info) => {
  const requests: string[] = [];
  page.on("request", request => requests.push(request.url()));
  await page.goto("/studio/legacy#outils/vid-blockout");
  const sheet = page.locator("[data-blockout-sheet]");
  await expect(sheet).toBeVisible();
  await expect(sheet.locator("[data-blockout-price]")).toHaveAttribute("data-blockout-price", "");
  await expect(sheet).not.toContainText("1463");
  await expect(sheet.locator("[data-blockout-confirm]")).toHaveText("Rendre le plan");
  await expect(sheet.locator("[data-blockout-confirm]")).toBeDisabled();

  await sheet.locator("[data-blockout-output]").fill("5");
  await expect(sheet.locator("[data-blockout-price]")).toHaveAttribute("data-blockout-price", "419");
  await expect(sheet.locator("[data-blockout-price]")).toHaveText(/≈\s+419 crédits estimés/);
  await expect(sheet.locator("[data-blockout-note]")).toContainText("ton guide");
  await expect(sheet.locator("[data-blockout-confirm]")).toBeDisabled();
  await sheet.screenshot({ path: `test-results/shots/blockout-panel-${info.project.name}.png` });

  await sheet.locator("[data-blockout-guide]").setInputFiles(GUIDE10);
  await expect(sheet.locator("[data-blockout-ratio]")).toHaveAttribute("data-blockout-ratio", "16:9");
  const price = sheet.locator("[data-blockout-price]");
  await expect(price).toHaveAttribute("data-blockout-price", "628");
  await expect(price).toHaveText(/≈\s+628 crédits estimés/);

  await sheet.locator("[data-blockout-guide]").setInputFiles(GUIDE5);
  await expect(price).toHaveAttribute("data-blockout-price", "419");
  await expect(price).toHaveText(/≈\s+419 crédits estimés/);

  await sheet.locator("[data-blockout-resolution='1080p']").click();
  await expect(price).toHaveAttribute("data-blockout-price", "1031");
  await expect(price).toHaveText(/≈\s+1\D*031 crédits estimés/);
  await sheet.locator("[data-blockout-resolution='4k']").click();
  await expect(price).toHaveAttribute("data-blockout-price", "1709");
  await expect(price).toHaveText(/≈\s+1\D*709 crédits estimés/);
  await sheet.locator("[data-blockout-resolution='720p']").click();
  await expect(price).toHaveAttribute("data-blockout-price", "419");

  for (const name of ["720p", "1080p", "4k"]) {
    const box = await sheet.locator(`[data-blockout-resolution="${name}"]`).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }
  const studio = sheet.locator("[data-blockout-music-studio]");
  expect((await studio.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await studio.click();
  await expect(sheet).toContainText("Aucun fichier enregistré dans le studio");
  await sheet.locator("[data-blockout-music]").setInputFiles(MUSIC);
  await expect(sheet).toContainText("music.wav");
  await expect(sheet.locator("input[type=url]")).toHaveCount(0);
  await sheet.locator("[data-blockout-confirm]").click();
  await expect(sheet.locator("[data-blockout-confirm]")).toHaveAttribute("data-blockout-confirm", "ready");
  await expect(price).toHaveText(/≈\s+419 crédits estimés/);
  await expect(sheet).not.toContainText(/\bAAA\b/);
  await expect(sheet).not.toContainText("Mira");
  expect(requests.some(url => /comfy\.org|fal\.ai|1463/.test(url))).toBe(false);
  expect(await sheet.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  await sheet.screenshot({ path: `test-results/shots/blockout-price-${info.project.name}.png` });
});
