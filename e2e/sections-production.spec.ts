import { expect, test } from "@playwright/test";
import { allowSubscribedUniverse } from "./helpers/universe-subscription";

// Section routes are aliases of the one shell. Nothing here submits a Comfy job.
test.beforeEach(async ({ context, page }) => {
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.hostname !== "127.0.0.1" || /^\/(cloud|api\/comfy|studio-agent)/.test(url.pathname))
      return route.abort("blockedbyclient");
    return route.continue();
  });
  await allowSubscribedUniverse(page);
});

test("les anciennes adresses atterrissent sur Tools, avec le projet et l’univers", async ({ page }) => {
  // The pipeline steps are retired (PR B): Shoot opens Shots, Edit the Montage tool. Never StoryWeave.
  await page.goto("/studio/cinema/shoot?project=atelier&plan=p1");
  await expect(page).toHaveURL(/\/studio\?project=atelier&u=cinema#outils\/video$/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "outils");
  await expect(page.locator("[data-outils-section=video]")).toBeVisible();

  await page.goto("/studio/anime/edit?project=atelier");
  await expect(page).toHaveURL(/project=atelier/);
  await expect(page).toHaveURL(/u=anime/);
  await expect(page).not.toHaveURL(/step=/);
  await expect(page).toHaveURL(/#outils\/montage$/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "montage");

  await page.goto("/studio/legacy?project=atelier#montage");
  await expect(page).toHaveURL(/\/studio\?project=atelier#outils\/montage$/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "montage");

  await page.goto("/studio/legacy#outils/ret-detourer");
  await expect(page).toHaveURL(/\/studio#outils\/ret-detourer$/);
  await expect(page.locator("[data-tool-panel=ret-detourer]")).toBeVisible();

  await page.goto("/studio/cinema/cast/ret-detourer?project=atelier");
  await expect(page).toHaveURL(/project=atelier/);
  await expect(page).toHaveURL(/u=cinema/);
  await expect(page).toHaveURL(/#outils\/ret-detourer$/);
  await expect(page.locator("[data-tool-panel=ret-detourer]")).toBeVisible();
});

test("cgi ouvre Cinéma ; anime et look ouvrent l'accueil anime", async ({ page }) => {
  await page.goto("/studio/cgi?source=shared");
  await expect(page).toHaveURL(/\/studio\?u=cinema&source=shared$/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "outils");
  await expect(page.locator("[data-section=cinema]")).toHaveAttribute("aria-pressed", "true");

  for (const from of ["/anime", "/look"]) {
    await page.goto(`${from}?source=shared`);
    await expect(page).toHaveURL(/\/studio\?/);
    await expect(page).toHaveURL(/[?&]u=anime(?:&|$)/);
    await expect(page).toHaveURL(/[?&]source=shared(?:&|$)/);
    await expect(page).not.toHaveURL(/step=/);
    await expect(page).not.toHaveURL(/#personnage/);
    await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "outils");
    await expect(page.locator("[data-section=anime]")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-storyboard-entry]")).toBeVisible();
  }
  await page.goto("/anime/bible?source=shared");
  await expect(page).toHaveURL(/source=shared/);
  await expect(page).toHaveURL(/u=anime/);
  await expect(page).toHaveURL(/bible=1/);
  await expect(page).toHaveURL(/#outils\/cast$/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "outils");
});

test("l’accueil n’a qu’un sélecteur d’univers, la Promptothèque est dans l’en-tête, sans Film dans la barre", async ({ page }) => {
  await page.goto("/studio");
  await expect(page.locator("[data-storyboard-entry]")).toBeVisible();
  await expect(page.locator("[data-film-nav-to]")).toHaveCount(0);
  await expect(page.locator("[data-top-film]")).toHaveCount(0);
  await expect(page.locator("[data-tab=film]")).toHaveCount(0);
  await expect(page.locator("[data-shell-row]")).toHaveCount(0);
  await expect(page.locator(".u-topbar [data-universe-pick], [data-shell-row] [data-universe-pick]")).toHaveCount(0);
  await expect(page.locator("[data-topbar] [data-promptotheque]")).toBeVisible();
  await expect(page.locator("[data-tabs] [data-promptotheque]")).toHaveCount(0);
  await expect(page.locator("[data-section=cinema]")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("[data-section=anime]")).toHaveAttribute("aria-pressed", "false");
  const widths = await page.evaluate(() => {
    const note = document.querySelector(".u-home-board .u-section-note");
    const board = document.querySelector(".u-home-board");
    if (!note || !board) return null;
    const noteBox = note.getBoundingClientRect();
    const boardBox = board.getBoundingClientRect();
    return { note: noteBox.width, board: boardBox.width };
  });
  expect(widths).not.toBeNull();
  expect(widths!.note).toBeGreaterThan(widths!.board * 0.9);
  await page.locator("[data-section=anime]").click();
  await expect(page).toHaveURL(/[?&]u=anime(?:&|$|#)/);
  await expect(page).not.toHaveURL(/#personnage$/);
  await expect(page).not.toHaveURL(/\/studio\/anime/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "outils");
  await expect(page.locator(".u-app")).toHaveAttribute("data-universe", "anime");
  await expect(page.locator("[data-section=anime]")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-section=cinema]")).toHaveAttribute("aria-pressed", "false");
  await page.locator("[data-section=cinema]").focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/[?&]u=cinema(?:&|$|#)/);
  await expect(page.locator("[data-section=cinema]")).toHaveAttribute("aria-pressed", "true");

  await page.goto("/studio/cinema/prompts");
  await expect(page).toHaveURL(/\/glossary\?u=cinema$/);
  const glossary = page.locator("[data-glossary]");
  await expect(glossary).toBeVisible();
  await expect(glossary.getByRole("searchbox")).toBeVisible();
  await expect(glossary.locator("[data-glossary-family]")).toBeVisible();
  await expect(glossary.locator("[data-glossary-cat]").first()).toHaveAttribute("data-glossary-cat", "framing");
  await expect(glossary.locator("[data-glossary-cat=framing]")).toHaveAttribute("aria-pressed", "true");
  await expect(glossary).toHaveAttribute("data-universe", "cinema");
  await expect(page.locator("[data-prompt-panel]")).toHaveCount(0);
  await expect(page.locator("[data-barre-input]")).toHaveCount(0);
});

test("copier une fiche n’écrit rien dans le champ, y compris depuis Finitions", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  // Finaliser is retired (PR B): its address opens the Finish section of Tools.
  await page.goto("/studio#finaliser");
  await expect(page).toHaveURL(/#outils\/finish$/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "outils");
  await expect(page.locator("[data-promptotheque]")).toBeVisible();
  await expect(page.locator("[data-prompt-panel]")).toHaveCount(0);

  await page.goto("/studio#outils/tous");
  await expect(page.locator("[data-barre-input]")).toBeEditable();
  await expect(page.locator("[data-barre-send]")).toBeDisabled();
  await expect(page.locator("[data-barre-why]")).toContainText(/Write what to create|Écris ce/);
  await page.locator("[data-barre-input]").fill("A red paper kite over a quiet harbour");
  const before = await page.locator("[data-barre-input]").inputValue();
  await expect(page.locator("[data-barre-send]")).toBeEnabled();
  await expect(page.locator("[data-prompt-panel]")).toHaveCount(0);
  await expect(page.locator("[data-prompt-card]")).toHaveCount(0);
  // A plain click opens the library over the studio; its « full page » link is the glossary.
  await page.locator("[data-promptotheque]").click();
  await expect(page.locator("[data-library-sheet]")).toBeVisible();
  await page.locator("[data-library-sheet-full]").click();
  await expect(page).toHaveURL(/\/glossary\?/);
  await expect(page).toHaveURL(/[?&]u=cinema(?:&|$)/);
  await expect(page).toHaveURL(/from=/);
  await expect(page.locator("[data-barre-input]")).toHaveCount(0);
  await page.locator("[data-glossary-cat=cinema]").click();
  await expect(page).toHaveURL(/[?&]cat=cinema(?:&|$)/);
  const copy = page.locator("[data-glossary-copy]").first();
  const box = await copy.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  await copy.click();
  await expect(page.locator("[data-glossary-status]")).toContainText(/copié|copied/i);
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text.length).toBeGreaterThan(80);
  expect(text).toContain("Preserve the existing subjects");
  expect(text).toContain("dusty ochre");
  expect(text).not.toContain("crowded industrial port");
  expect(text).not.toContain("patched work jacket");
  expect(text).not.toContain("35 mm");
  await expect(page.locator("[data-glossary-entry=industrial-realism] .g-blurb")).not.toContainText(/industrial port|35 mm|handheld/i);
  await page.locator("[data-glossary-back]").click();
  await expect(page.locator("[data-barre-input]")).toHaveValue(before);
  await page.locator("[data-promptotheque]").click();
  await page.locator("[data-library-sheet-full]").click();
  await expect(page.locator("[data-glossary-live]")).toBeAttached();
  await page.locator("[data-glossary-cat=cinema]").click();
  await page.locator("[data-glossary-use=industrial-realism]").click();
  await expect(page.locator("[data-barre-input]")).toHaveValue(before);
  await expect(page.locator("[data-barre-style]")).toBeVisible();
  await expect(page.locator("[data-barre-input]")).not.toHaveValue(/Preserve the existing subjects/);
  await expect(page.locator("[data-prompt-panel]")).toHaveCount(0);
  await expect(page.locator("[data-home-canvas=empty]")).toHaveCount(1);
  await expect(page.locator("[data-entry-hero]")).toHaveCount(0);
});

test("la coquille tient aux quatre tailles", async ({ page }) => {
  for (const [width, height] of [[390, 844], [844, 390], [1024, 600], [1280, 800]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/studio");
    await expect(page.locator("[data-promptotheque]")).toBeVisible();
    await expect(page.locator("[data-section=cinema]")).toBeVisible();
    await expect(page.locator(".u-topbar [data-universe-pick], [data-shell-row] [data-universe-pick]")).toHaveCount(0);
    const probe = await page.evaluate(() => {
      const controls = [...document.querySelectorAll<HTMLElement>("[data-promptotheque], [data-studio-guide], [data-section], [data-film-nav-to], [data-tabs] a")]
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
