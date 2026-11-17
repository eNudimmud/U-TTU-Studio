import { expect, test, type Page } from "@playwright/test";
import { simulateComfy } from "./helpers/simulate-comfy";
import { openToolsHub } from "./helpers/top-bar";
import { openTool } from "./helpers/tools-page";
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

test("hub : une carte par métier, recherche, bientôt absent, les anciennes adresses ouvrent une catégorie", async ({ page }) => {
  await page.goto("/studio/legacy#outils/tous");
  const hub = page.locator("[data-studio-entry]:not([data-early])");
  await expect(hub.getByRole("heading", { name: "Outils", level: 1 })).toBeVisible();
  await expect(hub.locator("[data-etat=bientot]")).toHaveCount(0);
  const search = hub.locator("[data-tools-search]");
  await search.fill("detourer");
  // Image cut-out stays. On the open-weights build the partner video cut-out stays off the list.
  if (process.env.NEXT_PUBLIC_GPU_QUEUE === "on") await expect(hub.locator("[data-task]")).toHaveCount(1);
  await expect(hub.locator("[data-task=remove-bg]")).toHaveAttribute("data-task-cards", /(^| )ret-detourer( |$)/);
  for (const word of process.env.NEXT_PUBLIC_GPU_QUEUE === "on" ? ["kling", "gommer"] : []) {
    await search.fill(word);
    await expect(hub.locator("[data-tools-results=\"0\"]")).toBeVisible();
  }
  await search.fill("animer");
  await expect(hub.locator("[data-task-cards~=vid-wan]")).toContainText("Animer une image");

  // CAST and DÉCOR are retired (PR B): their addresses open Make an image and 3D & sets.
  await page.goto("/studio/legacy#personnage");
  await expect(page).toHaveURL(/\/studio#outils\/make-image$/);
  await openToolsHub(page);
  await expect(page).toHaveURL(/#outils\/tous$/);
  await page.goto("/studio#decor");
  await expect(page).toHaveURL(/\/studio#outils\/3d$/);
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
  await expect(page.locator("[data-tools-category]").first()).toBeVisible();
  await expect(page.locator("[data-entry-film], [data-path], [data-rail-film], .u-chain, [data-film-nav-to]")).toHaveCount(0);
  await openTool(page, "vid-wan");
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

test("lignes : vignette, nom, ligne et devis estimé ; hauteurs égales", async ({ page }) => {
  await page.goto("/studio/legacy#outils/make-image");
  const hub = page.locator("[data-studio-entry]:not([data-early])");
  const rows = hub.locator("[data-task]");
  await expect(rows.first()).toBeVisible();
  const metrics = await rows.evaluateAll(nodes => nodes.map(node => {
    const thumb = node.querySelector(".u-outil-thumb");
    const name = node.querySelector(".u-tp-name");
    const box = (el: Element | null) => el ? el.getBoundingClientRect() : null;
    return {
      name: name?.textContent?.trim() ?? "",
      meta: node.querySelector(".u-tp-meta")?.textContent?.trim() ?? "",
      thumbH: Math.round(box(thumb)?.height ?? 0),
      height: Math.round(node.getBoundingClientRect().height),
    };
  }));
  expect(metrics.length).toBeGreaterThan(1);
  const thumb = metrics[0].thumbH;
  expect(thumb).toBeGreaterThan(40);
  for (const row of metrics) {
    expect(row.name.length).toBeGreaterThan(0);
    expect(row.meta).toMatch(/≈ .* crédits? estimés?|Abonnement Comfy|Sans crédits/);
    expect(row.thumbH).toBe(thumb);
    expect(row.height).toBeGreaterThanOrEqual(44);
  }
  const text = await hub.innerText();
  expect(text).not.toMatch(/\b(fal|Mira|AAA|Soon|Bientôt)\b/);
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

test("les titres restent sous la barre du haut et sous la recherche collante", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one run sets each viewport itself");
  const sizes = [
    { width: 1440, height: 900 },
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ];
  for (const size of sizes) {
    await page.setViewportSize(size);
    await page.goto("/studio/legacy#outils/fix-image");
    const hub = page.locator("[data-studio-entry]:not([data-early])");
    await expect(hub.locator("#u-tp-cat-title")).toBeVisible();
    const place = await page.evaluate(() => {
      const heading = document.querySelector<HTMLElement>("#u-tp-cat-title");
      const bar = document.querySelector<HTMLElement>(".u-top");
      const search = document.querySelector<HTMLElement>(".u-tp-search");
      if (!heading || !bar || !search) return null;
      window.scrollTo(0, 400);
      heading.scrollIntoView({ block: "start" });
      const top = heading.getBoundingClientRect().top;
      const searchBox = search.getBoundingClientRect();
      const sticky = getComputedStyle(search).position === "sticky";
      return { top: Math.round(top), barBottom: Math.round(bar.getBoundingClientRect().bottom), searchBottom: sticky ? Math.round(searchBox.bottom) : 0 };
    });
    expect(place, `${size.width}`).toBeTruthy();
    expect(place!.top, `${size.width} title under the bar`).toBeGreaterThanOrEqual(place!.barBottom - 1);
    expect(place!.top, `${size.width} title under the search`).toBeGreaterThanOrEqual(place!.searchBottom - 1);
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
