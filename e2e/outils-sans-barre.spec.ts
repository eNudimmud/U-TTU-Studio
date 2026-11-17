import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { simulateComfy } from "./helpers/simulate-comfy";
const quai = readFileSync("public/exemples/decor-quai-nuit.webp");

test("outil Animer : le résultat vidéo part au montage depuis la page outil", async ({ page }) => {
  test.setTimeout(120_000);
  const comfy = await simulateComfy(page);
  await page.goto("/studio/legacy#outils/vid-wan");
  const panel = page.locator("[data-tool-panel=vid-wan]");
  await panel.locator("[data-outil-input=image] input[type=file]").setInputFiles({ name: "quai.webp", mimeType: "image/webp", buffer: quai });
  await panel.locator("[data-tool-step=consigne] textarea").fill("La pluie tombe sur le quai");
  await panel.locator("[data-tool-go]").click();
  await panel.locator("[data-tool-confirm]").click();
  const result = page.locator("[data-tool-result=video]");
  await expect(result.locator("video")).toBeVisible({ timeout: 60_000 });
  expect(comfy.prompts.map(item => item.kind)).toEqual(["video"]);
  const add = result.locator("[data-tool-result-actions] [data-montage-add]");
  await expect(add).toHaveText("Ajouter au montage");
  await add.click();
  await expect(result.locator("[data-montage-done]")).toHaveText("Ajouté au montage", { timeout: 20_000 });
  await expect(page).toHaveURL(/#outils\/vid-wan$/);
  await page.goto("/studio/legacy#montage");
  const clip = page.locator('[data-fm-track="plans"] [data-fm-clip]');
  await expect(clip).toHaveCount(1, { timeout: 30_000 });
  const seconds = Number(await clip.getAttribute("data-end")) - Number(await clip.getAttribute("data-start"));
  expect(seconds).toBeGreaterThan(4);
  expect(seconds).toBeLessThan(6);
});

test("accès direct à l’agent Uttu unique", async ({ page }) => {
  await page.goto("/studio/legacy");
  await expect(page.locator("[data-chain-uttu]")).toHaveCount(0);
  await page.locator("[data-top-uttu]").click();
  await expect(page.locator("[data-assistant-panel]")).toBeVisible();
});

test("« Tous les outils » : la page Outils n’a plus de grande barre, la bulle Uttu s’en charge", async ({ page }) => {
  // The « Pars d’un exemple » gallery (and its link) left the home on 29.10.
  await page.goto("/studio/legacy");
  await expect(page.locator("[data-storyboard-entry]")).toBeVisible();
  await expect(page.locator("[data-barre]")).toHaveCount(0);
  await expect(page.locator("[data-ex-galerie], [data-ex-strip], [data-barre-all-link]")).toHaveCount(0);
  await page.goto("/studio/legacy#outils/tous");
  await expect(page).toHaveURL(/#outils\/tous$/);
  await expect(page.locator("[data-tous] [data-tools-category]").first()).toBeVisible();
  await expect(page.locator("[data-barre], [data-home-canvas]")).toHaveCount(0);
  // The page asks in its header; the only text field is the tool search.
  await expect(page.locator("[data-tous] textarea, [data-tous] [contenteditable]")).toHaveCount(0);
  await expect(page.locator("[data-tous] input")).toHaveCount(1);
  await expect(page.locator("[data-tous] input")).toHaveAttribute("data-tools-search", "");
});
