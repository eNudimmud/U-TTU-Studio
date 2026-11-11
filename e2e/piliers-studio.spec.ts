import { expect, test } from "@playwright/test";
import { allowSubscribedUniverse } from "./helpers/universe-subscription";

// Accueil du studio = Outils + conversation. CINEMA/ANIME s’ajoutent.
// Rien ici n’envoie un graphe : les routes payantes sont coupées.

test.beforeEach(async ({ context, page }) => {
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.hostname !== "127.0.0.1" || /^\/(cloud|api\/comfy|api\/prompt|studio-agent)/.test(url.pathname))
      return route.abort("blockedbyclient");
    return route.continue();
  });
  await allowSubscribedUniverse(page);
});

test("Outils et la bulle sont sur /studio, pas sous /legacy", async ({ page }) => {
  const paid: string[] = [];
  page.on("request", request => {
    if (/\/api\/prompt|comfy\.org|studio-agent/.test(request.url())) paid.push(request.url());
  });
  await page.goto("/studio");
  await expect(page).not.toHaveURL(/\/studio\/legacy/);
  await expect(page.locator("[data-studio-entry] [data-barre]")).toBeVisible();
  await expect(page.locator("[data-outils-search]")).toHaveCount(0);
  await page.locator("[data-home-tools]").click();
  await expect(page.locator("[data-outils-search]")).toBeVisible();
  await expect(page.locator("[data-section=cinema]")).toBeVisible();
  await expect(page.locator("[data-section=anime]")).toBeVisible();

  await page.locator("[data-barre-input]").fill("Un quai la nuit, sans rendu");
  await page.locator("[data-barre-send]").click();
  await expect(page.locator("[data-fil-user]")).toContainText("Un quai la nuit, sans rendu");
  await expect(page.locator("[data-fil-job=confirm]")).toBeVisible();
  await expect(page.locator("[data-fil-cancel]")).toBeVisible();
  expect(paid).toEqual([]);

  await page.goto("/studio#outils/img-qwen");
  await expect(page).toHaveURL(/\/studio#outils\/img-qwen$/);
  await expect(page.locator("[data-tool-panel=img-qwen]")).toBeVisible();
});

test("CINEMA et ANIME ouvrent la même coquille, avec leur univers", async ({ page }) => {
  for (const section of ["cinema", "anime"]) {
    await page.goto(`/studio/${section}/cast`);
    await expect(page).toHaveURL(new RegExp(`/studio\\?u=${section}&step=personnage#personnage$`));
    await expect(page.locator(".ps-chain")).toHaveCount(0);
    await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "lora");
    await expect(page.locator(`[data-universe-pick=${section}]`)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-promptotheque]")).toBeVisible();
    await expect(page.locator("[data-top-film]")).toHaveCount(0);
  }
});
