import { expect, test } from "@playwright/test";
import { allowSubscribedUniverse } from "./helpers/universe-subscription";
import { expectReadableActiveTab } from "./helpers/active-tab-contrast";

test.beforeEach(async ({ page }) => {
  await allowSubscribedUniverse(page);
});

// The top-bar « Prompt library » opens over the studio, Framing first, in both skins.
// The Tools page has no composer any more: a pick is copied, never sent to a bar.
for (const universe of ["cinema", "anime"] as const) {
  test(`the library opens over the studio (${universe}) and copies a camera prompt`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(`/studio?u=${universe}#outils/tous`);
    await page.locator("[data-topbar] [data-promptotheque]").click();
    await expect(page).toHaveURL(/\/studio/);
    const sheet = page.locator("[data-library-sheet]");
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveAttribute("data-universe", universe);
    await expect(sheet.locator("[data-glossary-cat]")).toHaveCount(3);
    await expect(sheet.locator("[data-glossary-cat=framing]")).toHaveAttribute("aria-pressed", "true");
    await expect(sheet.locator("[data-framing-card]").first()).toBeVisible();
    await expect(sheet.locator("[data-library-sheet-full]")).toHaveAttribute("href", new RegExp(`/glossary\\?u=${universe}&from=`));
    for (const control of await sheet.locator("[data-library-sheet-close], [data-library-sheet-full], [data-library-shelf]").all()) {
      const box = await control.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }

    await sheet.locator("[data-framing-card=low-angle]").click();
    const detail = page.locator("[data-framing-detail=low-angle]");
    await expect(detail).toBeVisible();
    await detail.locator("[data-framing-copy-detail]").click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("Change only the camera");
    await expect(detail.locator("[data-framing-use-go], [data-framing-use]")).toHaveCount(0);
  });
}

test("Escape closes the sheet; a style is copied; the page stays one click away", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/studio#outils/tous");
  await page.locator("[data-promptotheque]").click();
  const sheet = page.locator("[data-library-sheet]");
  await expect(sheet).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await page.locator("[data-promptotheque]").click();
  await sheet.locator("[data-glossary-cat=cinema]").click();
  await sheet.locator(".ps-style-card").first().click();
  await expect(page.locator("[data-style-use-go]")).toHaveCount(0);
  await page.locator(".ps-recipe .ps-actions button").first().click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/Preserve the existing subjects/);
  await page.locator(".ps-recipe .ps-dialog-head button").click();
  await expect(page.locator(".ps-recipe")).toHaveCount(0);
  await sheet.locator("[data-library-sheet-full]").click();
  await expect(page).toHaveURL(/\/glossary\?u=cinema&from=/);
});

test("from a tool page, the library opens over the tool and closes back to it", async ({ page }) => {
  await page.goto("/studio#outils/ret-detourer");
  await expect(page.locator("[data-tool-panel=ret-detourer]")).toBeVisible();
  await page.locator("[data-promptotheque]").click();
  const sheet = page.locator("[data-library-sheet]");
  await sheet.locator(".ps-library-search input").fill("dutch");
  await expect(sheet.locator("[data-framing-card=dutch-angle]")).toBeVisible();
  await sheet.locator("[data-library-sheet-close]").click();
  await expect(sheet).toHaveCount(0);
  await expect(page).toHaveURL(/#outils\/ret-detourer$/);
  await expect(page.locator("[data-tool-panel=ret-detourer]")).toBeVisible();
});

test("Shoot keeps its action budget: no library link there", async ({ page }) => {
  test.skip(true, "PR B : l’écran PRISE est injoignable (#prise ouvre Plans dans Tools) ; il est supprimé en PR E.");
  await page.goto("/studio#prise");
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "prise");
  await expect(page.locator("[data-promptotheque]")).toBeHidden();
});

test("the sheet keeps Framing, Cinema and Anime, and Anime cards show from the Cinema universe", async ({ page }) => {
  await page.goto("/studio?u=cinema#outils/tous");
  await page.locator("[data-topbar] [data-promptotheque]").click();
  const sheet = page.locator("[data-library-sheet]");
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveAttribute("data-universe", "cinema");
  await expect(sheet.locator("[data-glossary-cat]")).toHaveCount(3);
  await expect(sheet.locator("[data-glossary-cat=framing]")).toHaveText(/Framing|Cadrage|Kadrierung|Encuadre/);
  await expect(sheet.locator("[data-glossary-cat=cinema]")).toHaveText(/Cinema|Cinéma|Kino|Cine/);
  await expect(sheet.locator("[data-glossary-cat=anime]")).toHaveText("Anime");
  for (const control of await sheet.locator("[data-glossary-cat]").all()) {
    const box = await control.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }
  await expectReadableActiveTab(sheet.locator("[data-glossary-cat=framing]"));
  await sheet.locator("[data-glossary-cat=cinema]").click();
  await expectReadableActiveTab(sheet.locator("[data-glossary-cat=cinema]"));
  await sheet.locator("[data-glossary-cat=anime]").click();
  await expect(sheet.locator("[data-glossary-cat=anime]")).toHaveAttribute("aria-pressed", "true");
  await expectReadableActiveTab(sheet.locator("[data-glossary-cat=anime]"));
  await expect(sheet).toHaveAttribute("data-universe", "cinema");
  await expect(sheet.locator("[data-style-section=anime]").first()).toBeVisible();
  await expect(sheet.locator("[data-style-section=cinema]")).toHaveCount(0);
});
