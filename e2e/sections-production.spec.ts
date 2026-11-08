import { expect, test } from "@playwright/test";

// Section routes are aliases of the one shell. Nothing here submits a Comfy job.
test.beforeEach(async ({ context }) => {
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.hostname !== "127.0.0.1" || /^\/(cloud|api\/comfy|studio-agent)/.test(url.pathname))
      return route.abort("blockedbyclient");
    return route.continue();
  });
});

test("les anciennes adresses atterrissent sur le bon pas, avec le projet", async ({ page }) => {
  await page.goto("/studio/cinema/shoot?project=atelier&plan=p1");
  await expect(page).toHaveURL(/\/studio\?project=atelier&plan=p1&u=cinema&step=prise/);
  await expect(page).toHaveURL(/#prise$/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "prise");

  await page.goto("/studio/anime/edit?project=atelier");
  await expect(page).toHaveURL(/project=atelier/);
  await expect(page).toHaveURL(/u=anime/);
  await expect(page).toHaveURL(/step=montage/);
  await expect(page).toHaveURL(/#montage$/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "montage");

  await page.goto("/studio/legacy?project=atelier#montage");
  await expect(page).toHaveURL(/\/studio\/legacy\?project=atelier#montage$/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "montage");

  await page.goto("/studio/legacy#outils/ret-detourer");
  await expect(page).toHaveURL(/#outils\/ret-detourer$/);
  await expect(page.locator("[data-tool-panel=ret-detourer]")).toBeVisible();

  await page.goto("/studio/cinema/cast/ret-detourer?project=atelier");
  await expect(page).toHaveURL(/project=atelier/);
  await expect(page).toHaveURL(/u=cinema/);
  await expect(page).toHaveURL(/#outils\/ret-detourer$/);
  await expect(page.locator("[data-tool-panel=ret-detourer]")).toBeVisible();
});

test("cgi, anime et look ouvrent la coquille et gardent la query", async ({ page }) => {
  for (const [from, universe] of [["/studio/cgi", "cinema"], ["/anime", "anime"], ["/look", "anime"]] as const) {
    await page.goto(`${from}?source=shared`);
    await expect(page).toHaveURL(new RegExp(`/studio\\?source=shared&u=${universe}&step=personnage`));
    await expect(page).toHaveURL(/#personnage$/);
    await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "lora");
    await expect(page.locator(`[data-universe-pick=${universe}]`)).toHaveAttribute("aria-pressed", "true");
  }
  await page.goto("/anime/bible?source=shared");
  await expect(page).toHaveURL(/source=shared/);
  await expect(page).toHaveURL(/u=anime/);
  await expect(page).toHaveURL(/bible=1/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "lora");
});

test("la coquille montre le sélecteur, le fil et la Promptothèque, sans Film dans la barre", async ({ page }) => {
  await page.goto("/studio");
  await expect(page.locator("[data-film-nav-to]")).toHaveCount(5);
  await expect(page.locator("[data-top-film]")).toHaveCount(0);
  await expect(page.locator("[data-tab=film]")).toHaveCount(0);
  await expect(page.locator("[data-shell-row]")).toBeVisible();
  await expect(page.locator("[data-promptotheque]")).toBeVisible();
  await page.locator("[data-section=anime]").click();
  await expect(page).toHaveURL(/u=anime/);
  await expect(page).toHaveURL(/#personnage$/);
  await expect(page).not.toHaveURL(/\/studio\/anime/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "lora");
  await expect(page.locator("[data-universe-pick=anime]")).toHaveAttribute("aria-pressed", "true");

  await page.goto("/studio/cinema/prompts");
  const library = page.locator("[data-prompt-panel]");
  await expect(library).toBeVisible();
  await expect(library.getByRole("searchbox")).toBeVisible();
  await expect(library).toHaveAttribute("aria-label", "Promptothèque");
  await expect(page.locator(".u-prompt-scrim")).toHaveCount(0);
});

test("choisir une direction remplit le champ, et Finaliser n’a pas la Promptothèque", async ({ page }) => {
  await page.goto("/studio?promptotheque=1");
  const library = page.locator("[data-prompt-panel]");
  await expect(library).toBeVisible();
  await expect(page.locator("[data-barre-input]")).toBeEditable();
  const step = library.locator("[data-prompt-step=cast]");
  await expect(step).toHaveAttribute("aria-pressed", "true");
  const box = await step.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  await library.locator(".ps-style-card").first().click();
  await expect(page.locator("[data-barre-input]")).toHaveValue(/Character study/);
  await page.locator("dialog.ps-recipe .ps-primary").click();
  await expect(library).toHaveCount(0);
  await expect(page.locator("[data-barre-input]")).toHaveValue(/Character study/);
  await expect(page.locator("[data-home-canvas=empty]")).toHaveCount(1);
  await expect(page.locator("[data-home-work]")).toHaveCount(0);
  await expect(page.locator("[data-entry-hero]")).toHaveCount(0);

  await page.goto("/studio?promptotheque=1#finaliser");
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "finaliser");
  await expect(page.locator("[data-promptotheque]")).toHaveCount(0);
  await expect(page.locator("[data-prompt-panel]")).toHaveCount(0);
});

test("la coquille tient aux quatre tailles", async ({ page }) => {
  for (const [width, height] of [[390, 844], [844, 390], [1024, 600], [1280, 800]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/studio");
    await expect(page.locator("[data-promptotheque]")).toBeVisible();
    await expect(page.locator("[data-universe-pick=cinema]")).toBeVisible();
    const probe = await page.evaluate(() => {
      const controls = [...document.querySelectorAll<HTMLElement>("[data-shell-row] button, [data-film-nav-to], [data-tabs] a")]
        .filter(el => el.getClientRects().length > 0);
      return {
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        small: controls.filter(el => {
          const box = el.getBoundingClientRect();
          return box.width < 43.9 || box.height < 43.9;
        }).map(el => (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40)),
      };
    });
    expect(probe.overflow, `${width}×${height}`).toBeLessThanOrEqual(1);
    expect(probe.small, `${width}×${height}`).toEqual([]);
  }
});
