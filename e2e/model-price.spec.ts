import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { GENJUTSU_DEFAULT_RESOLUTION } from "../src/lib/outils/genjutsu";
import { modelPrice, modelPriceLabel } from "../src/lib/outils/model-label";
import { outilParId } from "../src/lib/outils/catalogue";
import { VEED_DEFAULT } from "../src/lib/outils/veed";

mkdirSync("test-results/shots", { recursive: true });

/** The options a freshly opened tool passes to the label (empty form, default settings). */
function openedLabel(id: string, name: string): string {
  const outil = outilParId(id);
  if (!outil) throw new Error(id);
  return modelPriceLabel(name, modelPrice(outil, {
    prompt: "",
    images: 0,
    fluidifier: false,
    mesh: "objet",
    resolution: GENJUTSU_DEFAULT_RESOLUTION,
    doublage: VEED_DEFAULT,
  }), "fr");
}

test("an image tool shows the model name and its price", async ({ page }, info) => {
  await page.goto("/studio/legacy#outils/img-klein");
  const panel = page.locator("[data-tool-panel=img-klein]");
  const current = panel.locator("[data-model-current]");
  await expect(current).toHaveText(openedLabel("img-klein", "GPT Image 2"));
  await expect(current).toContainText("GPT Image 2");
  await expect(current).toContainText(/≈ .+ crédits? estimés? par image/);
  await expect(panel).not.toContainText(/\bAAA\b/);
  expect(await panel.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  await panel.screenshot({ path: `test-results/shots/model-price-image-${info.project.name}.png` });
});

test("a video tool shows the model name and its price", async ({ page }, info) => {
  await page.goto("/studio/legacy#outils/vid-texte");
  const panel = page.locator("[data-tool-panel=vid-texte]");
  const current = panel.locator("[data-model-current]");
  await expect(current).toHaveText(openedLabel("vid-texte", "Pruna"));
  await expect(current).toContainText("Pruna");
  await expect(current).toContainText(/≈ .+ crédits? estimés?/);
  await expect(panel).not.toContainText(/\bAAA\b/);
  expect(await panel.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  await panel.screenshot({ path: `test-results/shots/model-price-video-${info.project.name}.png` });
});

test("change model options show the name and the price, and stay tappable", async ({ page }, info) => {
  await page.goto("/studio/legacy#outils/vid-wan");
  const panel = page.locator("[data-tool-panel=vid-wan]");
  const current = panel.locator("[data-model-current]");
  await expect(current).toHaveText(openedLabel("vid-wan", "Wan 2.7"));
  const menu = panel.locator("[data-model-menu] > button");
  await expect(menu).toBeVisible();
  expect((await menu.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await menu.click();
  const options = panel.locator("[data-model]");
  expect(await options.count()).toBeGreaterThan(1);
  for (const option of await options.all()) {
    await expect(option).toContainText(/crédits? estimés?/);
    await expect(option).not.toContainText(/\bAAA\b/);
    expect((await option.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  expect(await panel.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  await panel.screenshot({ path: `test-results/shots/model-price-menu-${info.project.name}.png` });
});
