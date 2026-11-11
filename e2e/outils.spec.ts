import { expect, test, type Page } from "@playwright/test";
import { simulateComfy } from "./helpers/simulate-comfy";
import { openToolsHub } from "./helpers/top-bar";
import { NOMBRE_OUTILS, OUTILS_HORS_CATALOGUE } from "../src/lib/outils/nombre";
// « Outils » : the hub, one panel for every tool, results with « Et ensuite ? » open.
// Comfy is simulated: nothing leaves, nothing is spent, nothing is cancelled.

type Graph = Record<string, { class_type: string }>;

async function watch(page: Page) {
  const graphs: Graph[] = [];
  let cancels = 0;
  await page.route(/\/api\/prompt$/, route => { graphs.push(route.request().postDataJSON()?.prompt ?? {}); return route.fallback(); });
  await page.route(/\/api\/(queue|interrupt)$/, route => { cancels += 1; return route.fulfill({ json: {} }); });
  return { graphs, cancels: () => cancels };
}

test("hub : un clic depuis la barre du haut, une carte par intention, recherche, bientôt absent", async ({ page }) => {
  await page.goto("/studio/legacy#outils/tous");
  const hub = page.locator("[data-studio-entry]");
  await expect(hub.getByRole("heading", { name: "Qu’est-ce qu’on tourne ?" })).toBeVisible();
  await expect(hub.locator("[data-outil]")).toHaveCount(NOMBRE_OUTILS - OUTILS_HORS_CATALOGUE);
  await expect(hub.locator("article[data-outil][data-etat=bientot]")).toHaveCount(0);
  await expect(hub.locator("[data-outil=ret-gommer]")).toHaveCount(0);
  await expect(hub.locator("[data-outil=vid-kling]")).toHaveCount(0);
  await expect(hub.locator("[data-outil=vid-wan]")).toContainText("Animer une image");
  for (const card of (await hub.locator("button[data-outil]").all()).slice(0, 6)) expect((await card.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await hub.locator("[data-outils-search]").fill("detourer");
  // Image cut-out stays. The partner video cut-out stays off the list.
  await expect(hub.locator("[data-outil]")).toHaveCount(1);

  await page.goto("/studio/legacy#personnage");
  await openToolsHub(page);
  await expect(page).toHaveURL(/#outils\/tous$/);
  await page.locator("[data-film-nav-to=scene]").click();
  // Credits mode has no GPU step strip. The tools live in the hub.
  await expect(page.locator("[data-step-tools=set]")).toHaveCount(0);
});

test("panneau unique : entrée, exemple, bouton nommé d'après l'action, le résultat du jour en grand avec « Et ensuite ? » ouvert", async ({ page }) => {
  await simulateComfy(page);
  const seen = await watch(page);
  await page.goto("/studio/legacy#outils/ret-detourer");
  const panel = page.locator("[data-tool-panel=ret-detourer]");
  await expect(panel).toBeVisible();
  const steps = await panel.locator("[data-tool-step]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-tool-step")));
  expect(steps[0]).toBe("modele");
  expect(steps).toContain("entree");
  expect(steps).not.toContain("protocole");
  const go = panel.locator("[data-tool-go]");
  await expect(go).toContainText("Détourer");
  await expect(go).toContainText("3,8");
  await expect(go).toBeEnabled();
  await panel.locator("[data-outil-sample=image]").click();
  await expect(panel.locator("[data-outil-input=image] img")).toBeVisible();
  expect((await go.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await go.click();
  await expect(panel.locator("[data-tool-ask]")).toBeVisible();
  await panel.locator("[data-tool-confirm]").click();
  await expect(panel.locator("[data-tool-done]")).toBeVisible({ timeout: 60_000 });
  // Only the run just made shows here, big, with « Et ensuite ? » open. Past runs live in Mes créations.
  await expect(page.locator("[data-tool-results]")).toHaveCount(0);
  const result = page.locator("[data-tool-result=image]");
  await expect(result.locator("img")).toBeVisible();
  expect((await result.locator("img").boundingBox())!.width).toBeGreaterThan(200);
  await expect(result.locator("[data-suite-toggle]")).toHaveAttribute("aria-expanded", "true");
  await expect(result.locator("[data-suite-item]").first()).toBeVisible();
  await expect(result.locator("[data-tool-result-lib]")).toHaveAttribute("href", /\/mon-studio$/);
  // Router cut-out, mocked. No Comfy graph is posted.
  expect(seen.graphs).toHaveLength(0);
  expect(seen.cancels()).toBe(0);
});

test("outil ouvert depuis un texte : le template officiel entier part, le résultat arrive dans Mes créations", async ({ page }) => {
  await simulateComfy(page);
  const seen = await watch(page);
  await page.goto("/studio/legacy#outils/img-qwen");
  const panel = page.locator("[data-tool-panel=img-qwen]");
  await panel.getByLabel("Consigne", { exact: true }).fill("Une gare la nuit, néons dorés, pluie fine.");
  await panel.locator("[data-tool-step=reglages] > button").click();
  await panel.locator("[data-tool-aspect=vertical]").click();
  await panel.locator("[data-tool-go]").click();
  await panel.locator("[data-tool-confirm]").click();
  await expect(panel.locator("[data-tool-done]")).toBeVisible({ timeout: 60_000 });
  expect(seen.graphs).toHaveLength(0);
  expect(seen.cancels()).toBe(0);
  // Mes créations: one library, the Images tab keeps it; its sheet reuses « Et ensuite ? » under Convertir / Retoucher.
  await page.goto("/mon-studio?type=images");
  await expect(page.locator("[data-creations-tab=images]")).toHaveAttribute("aria-pressed", "true");
  const card = page.locator(".u-asset-grid article").first();
  await expect(card).toBeVisible();
  await card.locator(".u-pick").click();
  const sheet = page.locator(".u-asset-detail");
  await expect(sheet.locator("[data-item-use]")).toBeVisible();
  await expect(sheet.locator("[data-suite-group=convert] [data-suite-item]").first()).toBeVisible();
  await expect(sheet.locator("[data-suite-group=retouch] [data-suite-item]").first()).toBeVisible();
  await page.locator("[data-creations-tab=videos]").click();
  await expect(page).toHaveURL(/type=videos/);
  await expect(page.locator(".u-asset-grid article")).toHaveCount(0);
});

test("sans compte relié : la raison et le lien « Relier mon compte » sont à côté du bouton éteint", async ({ page }) => {
  await page.goto("/studio/legacy#outils/img-klein");
  const panel = page.locator("[data-tool-panel=img-klein]");
  await panel.getByLabel("Consigne", { exact: true }).fill("Un toit au lever du jour.");
  await expect(page.locator("[data-entry-link]")).toBeVisible();
  await panel.locator("[data-tool-go]").click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("page de création unique : une carte ouvre son outil, le film ouvre PRISE", async ({ page }) => {
  await page.goto("/studio/legacy#outils/tous");
  await page.locator("button[data-outil=vid-wan]").click();
  await expect(page).toHaveURL(/#outils\/vid-wan$/);
  await page.goto("/studio/legacy#outils/tous");
  await page.locator("[data-entry-film]").click();
  await expect(page).toHaveURL(/#prise$/);
  await expect(page.locator(".u-chain")).toBeVisible();
});

test('passer d’un outil à l’autre : un seul panneau à la fois, plus de liste des anciens résultats', async ({ page }) => {
  await page.goto('/studio/legacy#outils/img-klein');
  await expect(page.locator('[data-tool-panel]')).toHaveCount(1);
  await page.evaluate(() => { location.hash = 'outils/vid-texte'; });
  await expect(page.locator('[data-tool-panel="vid-texte"]')).toBeVisible();
  await page.evaluate(() => { location.hash = 'outils/img-klein'; });
  await expect(page.locator('[data-tool-panel]')).toHaveCount(1);
  await expect(page.locator('[data-tool-panel="img-klein"] [data-tool-step=consigne] textarea')).toHaveCount(1);
  await expect(page.locator('[data-tool-results], [data-results-filter]')).toHaveCount(0);
});

test("brouillon : le texte et l’image d’un outil sont toujours là quand on y revient", async ({ page }) => {
  await page.goto("/studio/legacy#outils/img-klein");
  const panel = page.locator('[data-tool-panel="img-klein"]');
  await panel.locator("[data-tool-step=consigne] textarea").fill("un chat roux sur un toit");
  await page.evaluate(() => { location.hash = "outils/vid-texte"; });
  await expect(page.locator('[data-tool-panel="vid-texte"]')).toBeVisible();
  await page.evaluate(() => { location.hash = "outils/img-klein"; });
  await expect(panel.locator("[data-tool-step=consigne] textarea")).toHaveValue("un chat roux sur un toit");
  await page.reload();
  await expect(page.locator('[data-tool-panel="img-klein"] [data-tool-step=consigne] textarea')).toHaveValue("un chat roux sur un toit");
});

test("image rapide : devis GPT Image, Luma en second modèle", async ({ page }) => {
  await page.goto("/studio/legacy#outils/img-klein");
  const panel = page.locator("[data-tool-panel=img-klein]");
  await expect(panel.locator("[data-model-current]")).toHaveText("GPT Image");
  await expect(panel.locator("[data-tool-go]")).toContainText("1,5");
  await panel.locator("[data-model-menu] > button").click();
  await panel.locator("[data-model=img-luma]").click();
  await expect(panel.locator("[data-model-current]")).toHaveText("Luma Photon Flash");
  await expect(panel.locator("[data-tool-go]")).toContainText("1,19");
  await expect(panel.locator("[data-quick-fallback]")).toContainText("1,5");
});

test("compteur : l’annonce compte toutes les cartes affichées", async ({ page }) => {
  await page.goto("/studio/legacy#outils/tous");
  // F14 · the home paints before the studio opens; count once it is open (its prefs are read).
  const hub = page.locator("[data-studio-entry]:not([data-early])");
  await expect(hub.locator("[data-outil]")).toHaveCount(NOMBRE_OUTILS - OUTILS_HORS_CATALOGUE);
  const cards = await hub.locator(".u-outils-row > .u-outil-card").count();
  expect(cards).toBe(NOMBRE_OUTILS);
  await expect(hub.locator("[data-outils-tools] .eyebrow").first()).toContainText(`${cards} outils`);
});

test("détourer : une image, devis Router", async ({ page }) => {
  await page.goto("/studio/legacy#outils/ret-detourer");
  const panel = page.locator("[data-tool-panel=ret-detourer]");
  await expect(panel.locator("[data-outil-input=image]")).toBeVisible();
  await expect(panel.locator("[data-tool-go]")).toContainText("3,8");
});

test("vidéo depuis un texte : Veo est le second modèle", async ({ page }) => {
  await page.goto("/studio/legacy#outils/vid-texte");
  const panel = page.locator("[data-tool-panel=vid-texte]");
  await panel.locator("[data-model-menu] > button").click();
  await expect(panel.locator("[data-model=vid-veo]")).toBeVisible();
  await panel.locator("[data-model=vid-veo]").click();
  await expect(panel.locator("[data-model-current]")).toHaveText("Plan Veo");
});
