import { expect, test, type Page } from "@playwright/test";
import { openTool } from "./helpers/tools-page";

// F14 · /studio/legacy paints its home from the server HTML: the title, the creation bar and the film door
// do not wait for the scripts or the local studio. The canvas is empty until the visitor has a take.
// A stage address still opens behind the splash, and a saved link never flashes « Relier mon compte ». Nothing is sent, 0 credit.

const COPY = {
  fr: { open: "Ouvrir les storyboards" },
  en: { open: "Open the storyboards" },
  de: { open: "Storyboards öffnen" },
  es: { open: "Abrir los guiones gráficos" },
} as const;

/** The page as the server sends it: no script of the app runs (the inline boot script still does). Styles stay; they share the chunks path. */
async function serverHtmlOnly(page: Page) {
  await page.route(/\/_next\/static\/chunks\/.*\.js(?:\?|$)/, route => route.abort());
}

for (const [locale, copy] of Object.entries(COPY)) {
  test(`${locale} · the home and its film picture are in the server HTML, no splash`, async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "u-ttu-locale", value: locale, url: baseURL! }]);
    await serverHtmlOnly(page);
    await page.goto("/studio/legacy");
    await expect(page.locator("[data-storyboard-entry]")).toBeVisible();
    await expect(page.locator("[data-storyboard-entry] .u-primary")).toHaveText(copy.open);
    await expect(page.locator("[data-picture-shelf], [data-home-ragdollz], [data-home-gaming]")).toHaveCount(0);
    await expect(page.locator("[data-entry-hero]")).toHaveCount(0);
    await expect(page.locator("[data-splash]").filter({ visible: true })).toHaveCount(0);
    const box = (await page.locator("[data-storyboard-entry] .u-primary").boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
  });
}

test("a stage address shows the splash, not the home, before the studio opens", async ({ page }) => {
  await serverHtmlOnly(page);
  await page.goto("/studio/legacy#prise");
  await expect(page.locator("[data-splash]").filter({ visible: true })).toHaveCount(1);
  await expect(page.locator("[data-barre-home]")).toBeHidden();
});

test("a saved link never shows « Relier mon compte » on the early home", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("u-ttu-rendu", JSON.stringify({ mode: "session" })));
  await serverHtmlOnly(page);
  await page.goto("/studio/legacy");
  await expect(page.locator("[data-storyboard-entry]")).toBeVisible();
  await expect(page.locator("[data-entry-link]")).toBeHidden();
});

test("the same home stays once the studio is ready: no second mount, the film door works", async ({ page }) => {
  await page.addInitScript(() => {
    // Tag the home as soon as the server HTML has it; a remount would lose the tag.
    new MutationObserver((_, obs) => {
      const home = document.querySelector("[data-barre-home]");
      if (home) { home.setAttribute("data-first", ""); obs.disconnect(); }
    }).observe(document, { childList: true, subtree: true });
  });
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(String(error)));
  await page.goto("/studio/legacy");
  await expect(page.locator("[data-barre-home]:not([data-early])")).toBeVisible();
  await expect(page.locator("[data-barre-home][data-first]:not([data-early])")).toHaveCount(1);
  await expect(page.locator("[data-splash]")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.getAttributeNames().filter(name => name.startsWith("data-u-")))).toEqual([]);
  await page.goto("/studio/legacy#outils/tous");
  await expect(page.locator("[data-entry-film], [data-path]")).toHaveCount(0);
  await openTool(page, "vid-wan");
  await expect(page).toHaveURL(/#outils\/vid-wan$/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "outils");
  expect(errors).toEqual([]);
});
