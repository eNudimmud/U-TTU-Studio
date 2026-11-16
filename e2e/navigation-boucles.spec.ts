import { expect, test, type Page } from "@playwright/test";

// The bottom bar is Story, Tools, Library and Guide.
// The chain stays on a film stage. It is not on the story home, Tools, or Library.
// An old « Créer » link still lands on Story, and « ← Tous les outils » does not trap Back.

const current = (page: Page) => page.locator("[data-tabs] a[aria-current=page]");

test.describe("barre du bas et retours", () => {
  test.beforeEach(({}, info) => { test.skip(info.project.name !== "mobile", "bottom bar is the phone layout"); });

  test("deux onglets, et la chaîne ouvre le plan", async ({ page }) => {
    await page.goto("/studio/legacy");
    const tabs = page.locator("[data-tabs] a");
    await expect(tabs).toHaveCount(4);
    await expect(page.locator("[data-tab=guide]")).toHaveCount(1);
    await expect(page.locator("[data-tab=film]")).toHaveCount(0);
    await expect(page.locator("[data-top-film]")).toHaveCount(0);
    const hrefs = await tabs.evaluateAll(links => links.map(link => (link as HTMLAnchorElement).href));
    expect(new Set(hrefs).size).toBe(4);
    for (const id of ["story", "tools", "library"]) {
      await page.locator(`[data-tabs] a[data-tab=${id}]`).click();
      await expect(current(page)).toHaveAttribute("data-tab", id);
      for (const box of await tabs.all()) expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    // The film path on Tools opens the plan; the chain lives on that stage, not on Tools.
    await page.goto("/studio/legacy#outils/tous");
    await page.locator("[data-path=prise]").click();
    await expect(page.locator("[data-film-nav-to]")).toHaveCount(5);
    await expect(page.locator("[data-tabs]")).toBeHidden();
    await expect(page).toHaveURL(/#prise$/);
    await page.goto("/studio/legacy#outils");
    await expect(page.locator("[data-storyboard-entry]")).toBeVisible();
    await expect(page.locator("[data-sw-ask]")).toHaveCount(0);
  });

  test("un vieux lien #creer ouvre l'onglet Créer, pas Film", async ({ page }) => {
    await page.goto("/studio/legacy#creer");
    await expect(current(page)).toHaveAttribute("data-tab", "story");
    await expect(page.locator("[data-storyboard-entry]")).toBeVisible();
  });

  for (const card of ["[data-outil=img-klein]", "[data-outil-reperage]"]) {
    test(`retour d'un outil sans boucle (${card})`, async ({ page }) => {
      await page.goto("/mon-studio");
      await page.locator("[data-tabs] a[data-tab=story]").click();
      await expect(current(page)).toHaveAttribute("data-tab", "story");
      // Image tools and the scout card live on Tools, not on the Story tab.
      await page.locator("[data-tabs] a[data-tab=tools]").click();
      await expect(current(page)).toHaveAttribute("data-tab", "tools");
      await expect(page.locator(card).first()).toBeVisible();
      await page.locator(card).first().click();
      await expect(page.locator("[data-outils-back]")).toBeVisible();
      await page.locator("[data-outils-back]").click();
      await expect(page.locator("[data-outils-back]")).toHaveCount(0);
      await page.goBack();
      // Back leaves the list for the page before the tool was opened, never the tool again.
      await expect(page.locator("[data-outils-back]")).toHaveCount(0);
      // Story tab then Tools tab each added a step after /mon-studio.
      await page.goBack();
      await expect(page.locator("[data-outils-back]")).toHaveCount(0);
      await page.goBack();
      await expect(page).toHaveURL(/\/mon-studio$/);
    });
  }
});
