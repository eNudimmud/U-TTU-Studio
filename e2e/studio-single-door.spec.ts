import { expect, test } from "@playwright/test";
import { allowSubscribedUniverse } from "./helpers/universe-subscription";

test("the Story tab keeps the Cinema and Anime rooms, and Tools does not repeat them", async ({ page }) => {
  await page.goto("/studio");
  await expect(page.locator(".u-app")).toHaveAttribute("data-home", "story");
  await expect(page.locator("[data-universes]")).toBeVisible();
  await expect(page.locator("[data-section=cinema]")).toBeVisible();
  await expect(page.locator("[data-section=anime]")).toBeVisible();
  for (const id of ["cinema", "anime"] as const) {
    const box = await page.locator(`[data-section=${id}]`).boundingBox();
    expect(box!.height, id).toBeGreaterThanOrEqual(44);
    expect(box!.width, id).toBeGreaterThanOrEqual(44);
  }

  await page.goto("/studio#outils/tous");
  await expect(page.locator("[data-tous]")).toBeVisible();
  await expect(page.locator("[data-home-tools]")).toBeVisible();
  await expect(page.locator("[data-universes]")).toHaveCount(0);
  await expect(page.locator("[data-section=cinema], [data-section=anime]")).toHaveCount(0);
  await expect(page.locator('[data-outils-section="creer"] [data-outil]')).toHaveCount(5);

  await page.goto("/studio/legacy#outils/tous");
  await expect(page.locator("[data-tous]")).toBeVisible();
  await expect(page.locator("[data-universes]")).toHaveCount(0);
  await expect(page.locator("[data-section=cinema], [data-section=anime]")).toHaveCount(0);
});

test("the landing looks section is one studio door, and /anime still opens the studio", async ({ page }) => {
  await allowSubscribedUniverse(page);
  await page.goto("/");
  const looks = page.locator("#looks");
  await looks.scrollIntoViewIfNeeded();
  await expect(looks).toBeVisible();
  await expect(looks.locator("[data-look]")).toHaveCount(0);
  const door = looks.locator("[data-looks-studio]");
  await expect(door).toBeVisible();
  await expect(door).toHaveClass(/hv-gold/);
  await expect(door).toHaveText(/Enter the studio|Entrer dans le studio|Studio öffnen|Entrar al estudio/);
  const box = await door.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  expect(box!.width).toBeGreaterThanOrEqual(44);
  await expect(door).toHaveAttribute("href", /\/studio$/);

  await page.goto("/anime");
  await expect(page).toHaveURL(/[?&]u=anime/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-universe", "anime");
  await expect(page.locator("[data-section=anime]")).toHaveAttribute("aria-pressed", "true");

  await page.goto("/studio?u=cinema");
  await expect(page).toHaveURL(/[?&]u=cinema/);
  await expect(page.locator(".u-app")).toHaveAttribute("data-universe", "cinema");
  await expect(page.locator("[data-section=cinema]")).toHaveAttribute("aria-pressed", "true");
});
