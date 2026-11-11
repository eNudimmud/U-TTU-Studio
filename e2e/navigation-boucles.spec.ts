import { expect, test, type Page } from "@playwright/test";

// The bottom bar is Studio and My studio. The guide is a link on the workbench, not a tab.
// Film left that bar: the chain opens the plan.
// An old « Créer » link still lands on the studio, and « ← Tous les outils » does not trap Back.

const current = (page: Page) => page.locator("[data-tabs] a[aria-current=page]");

test.describe("barre du bas et retours", () => {
  test.beforeEach(({}, info) => { test.skip(info.project.name !== "mobile", "bottom bar is the phone layout"); });

  test("deux onglets, et la chaîne ouvre le plan", async ({ page }) => {
    await page.goto("/studio/legacy");
    const tabs = page.locator("[data-tabs] a");
    await expect(tabs).toHaveCount(2);
    await expect(page.locator("[data-tab=guide]")).toHaveCount(0);
    await expect(page.locator("[data-tab=film]")).toHaveCount(0);
    await expect(page.locator("[data-top-film]")).toHaveCount(0);
    const hrefs = await tabs.evaluateAll(links => links.map(link => (link as HTMLAnchorElement).href));
    expect(new Set(hrefs).size).toBe(2);
    for (const id of ["creer", "creations"]) {
      await page.locator(`[data-tabs] a[data-tab=${id}]`).click();
      await expect(current(page)).toHaveAttribute("data-tab", id);
      for (const box of await tabs.all()) expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    // The film chain replaces the bottom bar, so the plan stays within 12 actions.
    await page.goto("/studio/legacy");
    await page.locator("[data-film-nav-to=prise]").click();
    await expect(page.locator("[data-film-nav-to]")).toHaveCount(5);
    await expect(page.locator("[data-tabs]")).toBeHidden();
    await expect(page).toHaveURL(/#prise$/);
    await page.goto("/studio/legacy#outils");
    await expect(page.locator("textarea:visible")).toHaveCount(1);
  });

  test("un vieux lien #creer ouvre l'onglet Créer, pas Film", async ({ page }) => {
    await page.goto("/studio/legacy#creer");
    await expect(current(page)).toHaveAttribute("data-tab", "creer");
    await expect(page.locator("[data-barre-input]")).toBeVisible();
  });

  for (const card of ["[data-outil=img-klein]", "[data-outil-reperage]"]) {
    test(`retour d'un outil sans boucle (${card})`, async ({ page }) => {
      await page.goto("/mon-studio");
      await page.locator("[data-tabs] a[data-tab=creer]").click();
      await expect(current(page)).toHaveAttribute("data-tab", "creer");
      // The catalogue sits behind one control on the home. Opening it is not a new address.
      await page.locator("[data-home-tools]").click();
      await expect(page.locator(card).first()).toBeVisible();
      await page.locator(card).first().click();
      await expect(page.locator("[data-outils-back]")).toBeVisible();
      await page.locator("[data-outils-back]").click();
      await expect(page.locator("[data-outils-back]")).toHaveCount(0);
      await page.goBack();
      // Back leaves the list for the page before the tool was opened, never the tool again.
      await expect(page.locator("[data-outils-back]")).toHaveCount(0);
      await page.goBack();
      await expect(page).toHaveURL(/\/mon-studio$/);
    });
  }
});
