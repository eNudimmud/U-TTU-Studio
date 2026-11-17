import { expect, test } from "@playwright/test";
import { openCreations, openPlan } from "./helpers/top-bar";
import { NOMBRE_OUTILS_OPEN_WEIGHTS, OUTILS_HORS_CATALOGUE } from "../src/lib/outils/nombre";

// One top bar on every page: Créer, project switcher, search over tools and creations,
// recent tasks, the docked assistant, and the tool switch card. All local, nothing is sent.

async function openNav(page: import("@playwright/test").Page, selector: string) {
  await expect(async () => {
    if (await page.locator(selector).filter({ visible: true }).count()) return;
    await page.locator("[data-chain-menu], [data-top-burger]").filter({ visible: true }).first().click();
    await expect(page.locator(`#u-drawer ${selector}`)).toBeVisible({ timeout: 2000 });
  }).toPass();
  await page.locator(selector).filter({ visible: true }).first().click();
}

test("barre du haut : Récit ouvre l’histoire, Outils le catalogue, recherche Ctrl+K, assistant qui suit", async ({ page }) => {
  await page.goto("/studio/legacy#personnage");
  await expect(page.locator("[data-topbar]")).toBeVisible();
  // Story is the home. The credits catalogue is Tools (#outils/tous).
  // On a phone the links are in the menu; the bottom tab stays hidden on a film step.
  await openNav(page, "[data-top-studio]");
  await expect(page.locator("[data-storyboard-entry]")).toBeVisible();
  await expect(page.locator("[data-sw-ask]")).toHaveCount(0);
  await expect(page).not.toHaveURL(/#outils\/tous$/);
  await openNav(page, "[data-top-tools]");
  await expect(page.locator("[data-credits-space]")).toBeVisible();
  await expect(page).toHaveURL(/#outils\/tous$/);
  await expect(page.locator("[data-credits-space] [data-outil]")).toHaveCount(NOMBRE_OUTILS_OPEN_WEIGHTS - OUTILS_HORS_CATALOGUE);

  await page.keyboard.press("Control+k");
  const palette = page.locator("[data-palette]");
  await expect(palette).toBeVisible();
  await palette.locator("[data-palette-input]").fill("détour");
  await palette.locator("[data-palette-outil]").first().click();
  await expect(page).toHaveURL(/#outils\/[a-z0-9-]+$/);
  await expect(page.locator("[data-tool-panel]")).toHaveCount(1);

  await openPlan(page);
  const assistant = page.locator("[data-assistant-panel]");
  await expect(assistant).toBeVisible();
  await assistant.locator("[data-assistant-input]").fill("faire parler mon personnage");
  await expect(assistant.locator("[data-assistant-outil]").first()).toBeVisible();
  await openCreations(page);
  await expect(page).toHaveURL(/\/mon-studio/);
  // Uttu starts closed on every arrival, so a conversation does not stay over the next page.
  // The same button on My studio opens it again.
  await expect(page.locator("[data-assistant-panel]")).toHaveCount(0);
  await openPlan(page);
  await expect(page.locator("[data-assistant-panel]")).toBeVisible();
});

test("carte d'outil : récents et « Voir tous les outils » sans quitter le panneau", async ({ page }) => {
  await page.goto("/studio/legacy#outils/img-qwen");
  await expect(page.locator("[data-tool-panel=img-qwen]")).toBeVisible();
  await page.goto("/studio/legacy#outils/ret-modifier");
  const panel = page.locator("[data-tool-panel=ret-modifier]");
  await expect(panel).toBeVisible();
  await panel.locator("[data-tool-switch] > button").click();
  await panel.locator("[data-recent-outil=img-qwen]").click();
  await expect(page).toHaveURL(/#outils\/img-qwen$/);
  const back = page.locator("[data-tool-panel=img-qwen]");
  await back.locator("[data-tool-switch] > button").click();
  await back.locator("[data-switch-all]").click();
  await expect(page).toHaveURL(/#outils\/tous$/);
});

test("sélecteur de projet : créer un projet en un geste, il devient le projet en cours", async ({ page }) => {
  // The project switcher left the old step chain for the top bar (the drawer on a phone).
  await page.goto("/studio/legacy#outils/tous");
  await expect(page.locator("[data-outil]").first()).toBeVisible();
  const narrow = (page.viewportSize()?.width ?? 1280) < 768;
  const switcher = narrow
    ? page.locator("#u-drawer [data-project-switcher]")
    : page.locator(".u-topbar .u-top-left [data-project-switcher]");
  if (narrow) await page.locator("[data-top-burger]").filter({ visible: true }).first().click();
  await expect(switcher).toBeVisible();
  await switcher.locator("button").first().click();
  await expect(switcher.locator("[data-project-new]")).toBeVisible();
  await switcher.locator("[data-project-new]").fill("Court métrage");
  await switcher.locator("[data-project-create]").click();
  await expect(page.locator("[data-project-switcher]").filter({ visible: true }).first()).toContainText("Court métrage");
});

test("Mes créations : onglets par type dans l'adresse, densité gardée", async ({ page }) => {
  await page.goto("/mon-studio?type=sons");
  await expect(page.locator("[data-creations-tab=sons]")).toHaveAttribute("aria-pressed", "true");
  await page.locator("[data-creations-tab=personnages]").click();
  await expect(page).toHaveURL(/type=personnages/);
  await page.locator("[data-creations-density=dense]").click();
  await page.reload();
  await expect(page.locator("[data-creations-tab=personnages]")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-creations-density=dense]")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#coffre")).toBeVisible();
});

