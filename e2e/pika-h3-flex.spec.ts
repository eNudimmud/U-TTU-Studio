import { expect, test, type Page } from "@playwright/test";
import { simulateComfy } from "./helpers/simulate-comfy";

// Pika H3 Flex Ref2VA, third model of « Vidéo fidèle aux références » (MiniMax H3 stays the default).
// Comfy is simulated: nothing leaves, nothing is spent (0 crédits), nothing is cancelled.

type Graph = Record<string, { class_type: string; inputs: Record<string, unknown> }>;
const TURBO = "minimax_h3_ref2v_turbo_4step_v0.1_comfyui_bf16.safetensors";
const PIKA_LORA = "pika_h3_flex_ref2va_v1_bf16.safetensors";
const SIZES = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
  { width: 1920, height: 1080 },
] as const;

async function watch(page: Page) {
  const graphs: Graph[] = [];
  let cancels = 0;
  await page.route(/\/api\/prompt$/, route => { graphs.push(route.request().postDataJSON()?.prompt ?? {}); return route.fallback(); });
  await page.route(/\/api\/(queue|interrupt)$/, route => { cancels += 1; return route.fulfill({ json: {} }); });
  return { graphs, cancels: () => cancels };
}

async function pickKling(page: Page) {
  await page.goto("/studio/legacy#outils/vid-wan");
  const panel = page.locator("[data-tool-panel=vid-wan]");
  await expect(panel).toBeVisible();
  await panel.locator("[data-model-menu] > button").click();
  const choice = panel.locator("[data-model=vid-kling]");
  await expect(choice).toBeVisible();
  expect((await choice.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await choice.click();
  await expect(panel).toHaveAttribute("data-tool-model", "vid-kling");
  return panel;
}

test("Kling dans « Changer de modèle » : une image, une consigne, un devis Router", async ({ page }) => {
  const panel = await pickKling(page);
  await expect(page).toHaveURL(/#outils\/vid-kling$/);
  await expect(panel.locator("[data-outil-input=image]")).toBeVisible();
  await expect(panel.locator("[data-tool-step=consigne] textarea")).toBeVisible();
  await expect(panel.locator("[data-tool-go]")).toContainText("crédits estimés");
  await expect(panel).not.toContainText(/gratuit/i);
});

test("choisir Kling envoie le modèle Router, Comfy simulé, aucun graphe", async ({ page }) => {
  await simulateComfy(page);
  const seen = await watch(page);
  const router: string[] = [];
  await page.route(/\/api\/router\//, route => { router.push(route.request().url()); return route.fallback(); });
  const panel = await pickKling(page);
  await panel.locator("[data-outil-sample=image]").click();
  await expect(panel.locator("[data-outil-input=image] img")).toBeVisible();
  await panel.locator("[data-tool-step=consigne] textarea").fill("Uttu marche lentement le long du quai, la brume se lève.");
  await panel.locator("[data-tool-go]").click();
  await expect(panel.locator("[data-tool-ask]")).toBeVisible();
  await panel.locator("[data-tool-confirm]").click();
  await expect(panel.locator("[data-tool-done]")).toBeVisible({ timeout: 60_000 });
  expect(seen.graphs).toHaveLength(0);
  expect(router.some(url => url.includes("/kling/"))).toBe(true);
  expect(seen.cancels()).toBe(0);
});

test("Le routeur refuse Kling : le message reste sur l’outil, le modèle ne quitte pas le menu", async ({ page }) => {
  await simulateComfy(page);
  await page.route(/\/api\/router\//, route => route.fulfill({ status: 502, contentType: "application/json", headers: { "x-comfy-error-type": "provider_error" }, body: JSON.stringify({ error_type: "provider_error" }) }));
  const panel = await pickKling(page);
  await panel.locator("[data-outil-sample=image]").click();
  await panel.locator("[data-tool-step=consigne] textarea").fill("Uttu sur le quai.");
  await panel.locator("[data-tool-go]").click();
  await panel.locator("[data-tool-confirm]").click();
  await expect(panel.locator("[data-tool-fail]")).toBeVisible({ timeout: 20_000 });
  await expect(panel).toHaveAttribute("data-tool-model", "vid-kling");
  await panel.locator("[data-model-menu] > button").click();
  await expect(panel.locator("[data-model=vid-kling]")).toBeVisible();
});

for (const size of SIZES) {
  test(`Pika à ${size.width}×${size.height} : rien ne déborde, cibles d’au moins 44 px`, async ({ page }) => {
    await page.setViewportSize(size);
    const panel = await pickKling(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const targets = [
      panel.locator("[data-model-menu] > button"),
      panel.locator("[data-outil-sample=image]"),
      panel.locator("[data-outil-file=image]"),
      panel.locator("[data-tool-go]"),
    ];
    for (const target of targets) {
      const box = (await target.boundingBox())!;
      expect(box.height, await target.evaluate(node => node.outerHTML.slice(0, 80))).toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(size.width + 0.5);
    }
  });
}
