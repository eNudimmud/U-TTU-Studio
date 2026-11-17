import { expect, test } from "@playwright/test";
import { allowSubscribedUniverse } from "./helpers/universe-subscription";
import { expectReadableActiveTab } from "./helpers/active-tab-contrast";

test.beforeEach(async ({ page }) => {
  await allowSubscribedUniverse(page);
});

// The top-bar « Prompt library » opens over the studio, Framing first, in both skins.
for (const universe of ["cinema", "anime"] as const) {
  test(`the library opens over the studio (${universe}) and fills the bar's camera slot`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(`/studio?u=${universe}#outils/tous`);
    const input = page.locator("[data-barre-input]");
    await expect(input).toBeEditable();
    await input.fill("A red paper kite over a quiet harbour");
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
    await expect(input).toHaveValue("A red paper kite over a quiet harbour");

    await detail.locator("[data-framing-use-go]").click();
    await expect(sheet).toHaveCount(0);
    await expect(input).toHaveValue("A red paper kite over a quiet harbour");
    const chip = page.locator("[data-barre-camera]");
    await expect(chip).toBeVisible();
    await expect(chip).toContainText(/Contre-plongée|Low-angle/);
    const clear = page.locator("[data-barre-camera-clear]");
    expect((await clear.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    // The pick survives a reload with the draft, and leaves with one click.
    await page.reload();
    await expect(page.locator("[data-barre-camera]")).toBeVisible();
    await page.locator("[data-barre-camera-clear]").click();
    await expect(page.locator("[data-barre-camera]")).toHaveCount(0);
  });
}

test("Escape closes the sheet; a style goes to the style slot; the page stays one click away", async ({ page }) => {
  await page.goto("/studio#outils/tous");
  await expect(page.locator("[data-barre-input]")).toBeEditable();
  await page.locator("[data-promptotheque]").click();
  const sheet = page.locator("[data-library-sheet]");
  await expect(sheet).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await page.locator("[data-promptotheque]").click();
  await sheet.locator("[data-glossary-cat=cinema]").click();
  await sheet.locator(".ps-style-card").first().click();
  await page.locator("[data-style-use-go]").click();
  await expect(sheet).toHaveCount(0);
  await expect(page.locator("[data-barre-style]")).toBeVisible();
  await expect(page.locator("[data-barre-input]")).not.toHaveValue(/Preserve the existing subjects/);
  await page.locator("[data-promptotheque]").click();
  await sheet.locator("[data-library-sheet-full]").click();
  await expect(page).toHaveURL(/\/glossary\?u=cinema&from=/);
});

test("from a tool page, a pick lands in the home bar", async ({ page }) => {
  // The Finaliser stage is retired (PR B); a tool page has no creation bar either.
  await page.goto("/studio#outils/ret-detourer");
  await expect(page.locator("[data-tool-panel=ret-detourer]")).toBeVisible();
  await expect(page.locator("[data-barre-input]")).toHaveCount(0);
  await page.locator("[data-promptotheque]").click();
  const sheet = page.locator("[data-library-sheet]");
  await sheet.locator(".ps-library-search input").fill("dutch");
  await sheet.locator("[data-framing-card=dutch-angle]").click();
  await page.locator("[data-framing-use-go]").click();
  await expect(page.locator("[data-barre-input]")).toBeEditable();
  await expect(page.locator("[data-barre-camera]")).toBeVisible();
});

test("Shoot keeps its action budget: no library link there", async ({ page }) => {
  test.skip(true, "PR B : l’écran PRISE est injoignable (#prise ouvre Plans dans Tools) ; il est supprimé en PR E.");
  await page.goto("/studio#prise");
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "prise");
  await expect(page.locator("[data-promptotheque]")).toBeHidden();
});

test("the sheet keeps Framing, Cinema and Anime, and Anime cards show from the Cinema universe", async ({ page }) => {
  await page.goto("/studio?u=cinema#outils/tous");
  await expect(page.locator("[data-barre-input]")).toBeEditable();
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
