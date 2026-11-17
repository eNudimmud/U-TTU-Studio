import { expect, test, type Page } from "@playwright/test";
import { simulateComfy } from "./helpers/simulate-comfy";
import { openToolsHub } from "./helpers/top-bar";
import { NOMBRE_OUTILS_OPEN_WEIGHTS, OUTILS_HORS_CATALOGUE } from "../src/lib/outils/nombre";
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
  await expect(hub.getByRole("heading", { name: "Qu’est-ce que tu veux faire ?" })).toBeVisible();
  await expect(hub.locator("[data-outil]")).toHaveCount(NOMBRE_OUTILS_OPEN_WEIGHTS - OUTILS_HORS_CATALOGUE);
  await expect(hub.locator("article[data-outil][data-etat=bientot]")).toHaveCount(0);
  await expect(hub.locator("[data-outil=ret-gommer]")).toHaveCount(0);
  await expect(hub.locator("[data-outil=vid-kling]")).toHaveCount(0);
  await expect(hub.locator("[data-outil=vid-wan]")).toContainText("Animer une image");
  for (const card of (await hub.locator("button[data-outil]").all()).slice(0, 6)) expect((await card.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await hub.locator("[data-outils-search]").fill("detourer");
  // Image cut-out stays. The partner video cut-out stays off the list.
  await expect(hub.locator("[data-outil]")).toHaveCount(1);

  // CAST and DÉCOR are retired (PR B): their addresses open the Characters and Places sections of Tools.
  await page.goto("/studio/legacy#personnage");
  await expect(page).toHaveURL(/\/studio#outils\/cast$/);
  await openToolsHub(page);
  await expect(page).toHaveURL(/#outils\/tous$/);
  await page.goto("/studio#decor");
  await expect(page).toHaveURL(/\/studio#outils\/set$/);
  await expect(page.locator("[data-step-tools]")).toHaveCount(0);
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
  expect(Object.values(seen.graphs.at(-1) ?? {}).map(node => node.class_type)).toEqual(expect.arrayContaining(["RemoveBackground", "SaveImage"]));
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
  const graph = seen.graphs.at(-1) ?? {};
  expect(Object.values(graph).map(node => node.class_type).some(type => /^SaveImage/.test(type))).toBe(true);
  expect(JSON.stringify(graph)).toContain("Une gare la nuit");
  expect(JSON.stringify(graph)).toContain("9:16");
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

test("page de création unique : une carte ouvre son outil, plus de porte vers l’ancien pipeline", async ({ page }) => {
  await page.goto("/studio/legacy#outils/tous");
  await expect(page.locator("[data-outil]").first()).toBeVisible();
  await expect(page.locator("[data-entry-film], [data-path], [data-rail-film], .u-chain, [data-film-nav-to]")).toHaveCount(0);
  await page.locator("button[data-outil=vid-wan]").click();
  await expect(page).toHaveURL(/#outils\/vid-wan$/);
});

test('passer d’un outil à l’autre : un seul panneau à la fois, plus de liste des anciens résultats', async ({ page }) => {
  await page.goto('/studio/legacy#outils/img-klein');
  await expect(page.locator('[data-tool-panel]')).toHaveCount(1);
  await page.evaluate(() => { location.hash = 'outils/vid-parler'; });
  await expect(page.locator('[data-tool-panel="vid-parler"]')).toBeVisible();
  await page.evaluate(() => { location.hash = 'outils/img-klein'; });
  await expect(page.locator('[data-tool-panel]')).toHaveCount(1);
  await expect(page.locator('[data-tool-panel="img-klein"] [data-tool-step=consigne] textarea')).toHaveCount(1);
  await expect(page.locator('[data-tool-results], [data-results-filter]')).toHaveCount(0);
});

test("brouillon : le texte et l’image d’un outil sont toujours là quand on y revient", async ({ page }) => {
  await page.goto("/studio/legacy#outils/img-klein");
  const panel = page.locator('[data-tool-panel="img-klein"]');
  await panel.locator("[data-tool-step=consigne] textarea").fill("un chat roux sur un toit");
  await page.evaluate(() => { location.hash = "outils/vid-parler"; });
  await expect(page.locator('[data-tool-panel="vid-parler"]')).toBeVisible();
  await page.evaluate(() => { location.hash = "outils/img-klein"; });
  await expect(panel.locator("[data-tool-step=consigne] textarea")).toHaveValue("un chat roux sur un toit");
  await page.reload();
  await expect(page.locator('[data-tool-panel="img-klein"] [data-tool-step=consigne] textarea')).toHaveValue("un chat roux sur un toit");
});

test("raccord : deux cases visibles, image de départ et image d’arrivée", async ({ page }) => {
  await page.goto("/studio/legacy#outils/vid-raccord");
  const panel = page.locator("[data-tool-panel]").first();
  await expect(panel.locator("[data-outil-input=image]")).toBeVisible();
  await expect(panel.locator("[data-outil-input=image2]")).toBeVisible();
  await expect(panel.locator("[data-outil-input=image] .u-label")).toHaveText("Image de départ");
  await expect(panel.locator("[data-outil-input=image2] .u-label")).toHaveText("Image d’arrivée");
});

test("étagères : le nom reste sous la vignette, le modèle et le devis sur la ligne suivante, hauteurs égales", async ({ page }) => {
  await page.goto("/studio/legacy#outils/tous");
  const hub = page.locator("[data-studio-entry]:not([data-early])");
  await expect(hub.locator("[data-outil]").first()).toBeVisible();
  const shelf = hub.locator("[data-outils-section=creer]");
  const cards = shelf.locator(".u-outil-card");
  const count = await cards.count();
  expect(count).toBeGreaterThan(1);
  const metrics = await cards.evaluateAll(nodes => nodes.map(node => {
    const thumb = node.querySelector(".u-outil-thumb");
    const name = node.querySelector(".u-outil-name");
    const meta = node.querySelector(".u-outil-meta");
    const style = (el: Element | null) => el ? getComputedStyle(el) : null;
    const box = (el: Element | null) => el ? el.getBoundingClientRect() : null;
    return {
      name: name?.textContent?.trim() ?? "",
      meta: meta?.textContent?.trim() ?? "",
      nameHidden: style(name)?.visibility === "hidden" || style(name)?.display === "none",
      thumbH: Math.round(box(thumb)?.height ?? 0),
      nameTop: Math.round(box(name)?.top ?? 0),
      thumbBottom: Math.round(box(thumb)?.bottom ?? 0),
    };
  }));
  const height = metrics[0].thumbH;
  expect(height).toBeGreaterThan(40);
  for (const card of metrics) {
    expect(card.name.length).toBeGreaterThan(0);
    expect(card.meta).toMatch(/≈/);
    expect(card.nameHidden).toBe(false);
    expect(card.thumbH).toBe(height);
    expect(card.nameTop).toBeGreaterThanOrEqual(card.thumbBottom - 1);
  }
  await expect(hub.locator("[data-etat=bientot]")).toHaveCount(0);
  const text = await hub.innerText();
  expect(text).not.toMatch(/\b(fal|Mira|AAA|Soon|Bientôt)\b/);
});

test("compteur : l’annonce compte toutes les cartes affichées", async ({ page }) => {
  await page.goto("/studio/legacy#outils/tous");
  // F14 · the home paints before the studio opens; count once it is open (its prefs are read).
  const hub = page.locator("[data-studio-entry]:not([data-early])");
  await expect(hub.locator("[data-outil]")).toHaveCount(NOMBRE_OUTILS_OPEN_WEIGHTS - OUTILS_HORS_CATALOGUE);
  // The two « import your own » cards (Characters, Places) are counted in the announcement, not in the catalogue.
  const cards = await hub.locator(".u-outils-row > .u-outil-card:not([data-own-import])").count();
  expect(cards).toBe(NOMBRE_OUTILS_OPEN_WEIGHTS);
  await expect(hub.locator(".u-outils-row > [data-own-import]")).toHaveCount(2);
  const shelves = await hub.locator("[data-credits-space] .u-family-n").evaluateAll(nodes => nodes.reduce((sum, node) => sum + Number(node.textContent), 0));
  await expect(hub.locator("[data-outils-tools] .eyebrow").first()).toContainText(`${shelves} outils`);
});

test("copier la lumière d’une image : deux cases nommées, ton portrait et l’image de lumière", async ({ page }) => {
  await page.goto("/studio/legacy#outils/ret-lumiere-image");
  const panel = page.locator("[data-tool-panel]").first();
  await expect(panel.locator("[data-outil-input=image]")).toBeVisible();
  await expect(panel.locator("[data-outil-input=image2]")).toBeVisible();
  await expect(panel.locator("[data-outil-input=image] .u-label")).toHaveText("Portrait");
  await expect(panel.locator("[data-outil-input=image2] .u-label")).toHaveText("Lumière à copier");
  await expect(panel.locator("[data-tool-step=consigne]")).toHaveCount(0);
  await expect(panel.locator("[data-tool-go]")).toContainText("≈ 3 crédits");
});

test("les titres de rayon restent sous les barres collantes", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one run sets each viewport itself");
  const sizes = [
    { width: 1440, height: 900 },
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ];
  for (const size of sizes) {
    await page.setViewportSize(size);
    await page.goto("/studio/legacy#outils/tous");
    const hub = page.locator("[data-studio-entry]:not([data-early])");
    await expect(hub.locator("[data-home-tools]")).toBeVisible();
    const place = await page.evaluate(() => {
      const heading = document.querySelector<HTMLElement>("[data-home-tools]");
      const shelf = document.querySelector<HTMLElement>("[data-outils-section=retoucher] h2");
      const bar = document.querySelector<HTMLElement>(".u-top");
      if (!heading || !shelf || !bar) return null;
      heading.scrollIntoView({ block: "start" });
      const afterTools = heading.getBoundingClientRect();
      shelf.scrollIntoView({ block: "start" });
      const afterShelf = shelf.getBoundingClientRect();
      const barBox = bar.getBoundingClientRect();
      return {
        toolsTop: Math.round(afterTools.top),
        shelfTop: Math.round(afterShelf.top),
        barBottom: Math.round(barBox.bottom),
      };
    });
    expect(place, `${size.width}`).toBeTruthy();
    expect(place!.toolsTop, `${size.width} tools`).toBeGreaterThanOrEqual(place!.barBottom - 1);
    expect(place!.shelfTop, `${size.width} shelf`).toBeGreaterThanOrEqual(place!.barBottom - 1);
  }
});

test("FastH3, second modèle de « Vidéo fidèle aux références » : deux cases nommées, personnage et lieu", async ({ page }) => {
  await page.goto("/studio/legacy#outils/vid-fasth3");
  const panel = page.locator("[data-tool-panel]").first();
  await expect(panel.locator("[data-tool-step=modele]")).toContainText("Lieu plus fidèle (multi-références)");
  await expect(panel.locator("[data-outil-input=image] .u-label")).toHaveText("Personnage");
  await expect(panel.locator("[data-outil-input=image2] .u-label")).toHaveText("Lieu");
  await expect(panel.locator("[data-tool-step=consigne] textarea")).toBeVisible();
  await expect(panel.locator("[data-tool-go]")).toContainText("≈ 8 crédits");
});
