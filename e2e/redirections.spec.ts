import { expect, test, type Page } from "@playwright/test";
import { allowSubscribedUniverse } from "./helpers/universe-subscription";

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

async function landsOnSection(page: Page, section: string) {
  await expect(page).toHaveURL(new RegExp(`/studio(\\?[^#]*)?#outils/${section}$`));
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "outils");
  // The section when this build has tools in it, else the Tools list (open-weights builds have no Characters).
  const shelf = page.locator(`[data-outils-section=${section}]`);
  await expect(page.locator("[data-outils-tools]")).toBeAttached();
  if (await shelf.count()) await expect(shelf).toBeInViewport();
  else await expect(page.locator("[data-outils-tools]")).toBeInViewport();
  await expect(page.locator("[data-step-tools], .u-film-plans, [data-storyboard-entry]")).toHaveCount(0);
  await expect(page).not.toHaveURL(/storyboard|storyweave/);
}

const SECTIONS: [string, string][] = [
  ["#personnage", "cast"], ["#lora", "cast"], ["#look", "cast"],
  ["#scene", "set"], ["#decor", "set"], ["#lieu", "set"],
  ["#prise", "video"], ["#take", "video"], ["#plan", "video"],
  ["#finaliser", "finish"], ["#finish", "finish"],
];

test("les anciennes ancres du studio ouvrent la section Tools", async ({ page }) => {
  for (const [hash, section] of SECTIONS) {
    await page.goto(`/studio${hash}`);
    await landsOnSection(page, section);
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
    ["/studio/cinema/cast?project=atelier", /\/studio\?project=atelier&u=cinema#outils\/cast$/, "cast"],
    ["/studio/anime/set", /\/studio\?u=anime#outils\/set$/, "set"],
    ["/studio/cinema/shoot?project=atelier&plan=p1", /\/studio\?project=atelier&u=cinema#outils\/video$/, "video"],
    ["/studio/anime/finish", /\/studio\?u=anime#outils\/finish$/, "finish"],
    ["/studio?step=prise", /\/studio#outils\/video$/, "video"],
    ["/studio/legacy#personnage", /\/studio#outils\/cast$/, "cast"],
    ["/studio/legacy?project=atelier#prise", /\/studio\?project=atelier#outils\/video$/, "video"],
  ];
  for (const [from, to, section] of routes) {
    await page.goto(from);
    await expect(page, from).toHaveURL(to);
    await landsOnSection(page, section);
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

test("un ancien favori sur / (#prise) ouvre la section Plans", async ({ page }) => {
  await page.goto("/#prise");
  await landsOnSection(page, "video");
});

test("en anglais aussi, une ancienne adresse atterrit sur une section nommée", async ({ page, context }) => {
  await context.addCookies([{ name: "u-ttu-locale", value: "en", url: "http://127.0.0.1:3000" }]);
  await page.goto("/studio/cinema/shoot");
  await landsOnSection(page, "video");
  await expect(page.locator("[data-outils-section=video] h2")).toContainText("Shots");
  await page.goto("/studio#personnage");
  await expect(page).toHaveURL(/#outils\/cast$/);
  await expect(page.locator("[data-outils-tools] h2")).toContainText("Tools");
});

test("la carte Montage ouvre l’outil Montage (#outils/montage), jamais PRISE", async ({ page }) => {
  await page.goto("/studio#outils/montage");
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "montage");
  await page.goto("/studio#outils/tous");
  const bench = page.locator("[data-local-tool=montage]");
  await bench.scrollIntoViewIfNeeded();
  await bench.click();
  await expect(page).toHaveURL(/#outils\/montage$/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-studio", "montage");
});
