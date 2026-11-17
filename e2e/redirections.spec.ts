import { expect, test, type Page } from "@playwright/test";
import { allowSubscribedUniverse } from "./helpers/universe-subscription";
import { openTool } from "./helpers/tools-page";

// PR B · Old pipeline addresses land on Tools, never on StoryWeave and never on a blank page.
// Nothing here talks to Comfy.
test.beforeEach(async ({ context, page }) => {
  await allowSubscribedUniverse(page);
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.hostname !== "127.0.0.1" || /^\/(cloud|api\/comfy|studio-agent)/.test(url.pathname)) return route.abort("blockedbyclient");
    return route.continue();
  });
});

async function landsOnCategory(page: Page, category: string) {
  await expect(page).toHaveURL(new RegExp(`/studio(\\?[^#]*)?#outils/${category}$`));
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "outils");
  await expect(page.locator(`[data-tools-page="${category}"]`)).toBeInViewport();
  await expect(page.locator("[data-step-tools], .u-film-plans, [data-storyboard-entry]")).toHaveCount(0);
  await expect(page).not.toHaveURL(/storyboard|storyweave/);
}

const SECTIONS: [string, string][] = [
  ["#personnage", "make-image"], ["#lora", "make-image"], ["#look", "make-image"],
  ["#scene", "3d"], ["#decor", "3d"], ["#lieu", "3d"],
  ["#prise", "make-video"], ["#take", "make-video"], ["#plan", "make-video"],
  ["#finaliser", "fix-image"], ["#finish", "fix-image"],
];

test("les anciennes ancres du studio ouvrent une catégorie de Tools", async ({ page }) => {
  for (const [hash, category] of SECTIONS) {
    await page.goto(`/studio${hash}`);
    await landsOnCategory(page, category);
  }
});

test("Montage ouvre l’outil Montage ; la bibliothèque ouvre Mes créations", async ({ page }) => {
  for (const hash of ["#montage", "#edit"]) {
    await page.goto(`/studio?project=atelier${hash}`);
    await expect(page).toHaveURL(/\/studio\?project=atelier#outils\/montage$/);
    await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "montage");
  }
  await page.goto("/studio#sphere");
  await expect(page).toHaveURL(/\/mon-studio$/);
});

test("les anciennes routes et ?step= redirigent côté serveur, en gardant projet et univers", async ({ page }) => {
  const routes: [string, RegExp, string][] = [
    ["/studio/cinema/cast?project=atelier", /\/studio\?project=atelier&u=cinema#outils\/make-image$/, "make-image"],
    ["/studio/anime/set", /\/studio\?u=anime#outils\/3d$/, "3d"],
    ["/studio/cinema/shoot?project=atelier&plan=p1", /\/studio\?project=atelier&u=cinema#outils\/make-video$/, "make-video"],
    ["/studio/anime/finish", /\/studio\?u=anime#outils\/fix-image$/, "fix-image"],
    ["/studio?step=prise", /\/studio#outils\/make-video$/, "make-video"],
    ["/studio/legacy#personnage", /\/studio#outils\/make-image$/, "make-image"],
    ["/studio/legacy?project=atelier#prise", /\/studio\?project=atelier#outils\/make-video$/, "make-video"],
  ];
  for (const [from, to, section] of routes) {
    await page.goto(from);
    await expect(page, from).toHaveURL(to);
    await landsOnCategory(page, section);
  }
  await page.goto("/studio/anime/edit");
  await expect(page).toHaveURL(/\/studio\?u=anime#outils\/montage$/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "montage");

  for (const [from, universe] of [["/studio/cinema", "cinema"], ["/studio/anime", "anime"], ["/studio/cgi?source=shared", "cinema"]] as const) {
    await page.goto(from);
    await expect(page).toHaveURL(new RegExp(`/studio\\?(.*&)?u=${universe}(&|$)`));
    await expect(page).not.toHaveURL(/#|step=/);
    await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "outils");
  }
  await page.goto("/studio/legacy#outils/ret-detourer");
  await expect(page).toHaveURL(/\/studio#outils\/ret-detourer$/);
  await expect(page.locator("[data-tool-panel=ret-detourer]")).toBeVisible();
});

test("un ancien favori sur / (#prise) ouvre « Créer une vidéo »", async ({ page }) => {
  await page.goto("/#prise");
  await landsOnCategory(page, "make-video");
});

test("en anglais aussi, une ancienne adresse atterrit sur une catégorie nommée", async ({ page, context }) => {
  await context.addCookies([{ name: "u-ttu-locale", value: "en", url: "http://127.0.0.1:3000" }]);
  await page.goto("/studio/cinema/shoot");
  await landsOnCategory(page, "make-video");
  await expect(page.locator("#u-tp-cat-title")).toContainText("Make a video");
  await page.goto("/studio#personnage");
  await expect(page).toHaveURL(/#outils\/make-image$/);
  await expect(page.locator("#u-title")).toContainText("Tools");
});

test("« Monter un film » ouvre l’outil Montage (#outils/montage), jamais PRISE", async ({ page }) => {
  await page.goto("/studio#outils/montage");
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "montage");
  await page.goto("/studio#outils/tous");
  await openTool(page, "montage");
  await expect(page).toHaveURL(/#outils\/montage$/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "montage");
});
