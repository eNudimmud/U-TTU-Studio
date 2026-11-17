import { expect, test } from "@playwright/test";

test("the Story tab keeps the door, connect and universes, and leaves the catalogue on Tools", async ({ page }) => {
  await page.goto("/studio");
  await expect(page.locator(".u-app")).toHaveAttribute("data-home", "story");
  await expect(page.locator("[data-storyboard-entry]")).toBeVisible();
  await expect(page.locator("[data-entry-link]")).toBeVisible();
  await expect(page.locator("[data-universes]")).toBeVisible();
  await expect(page.locator("[data-picture-shelf], [data-home-ragdollz], [data-home-gaming], [data-home-pair]")).toHaveCount(0);
  const connect = page.locator("[data-entry-link] .u-secondary");
  const box = await connect.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  expect(box!.width).toBeGreaterThanOrEqual(44);

  await page.goto("/studio#outils/tous");
  await expect(page.locator("[data-tous]")).toBeVisible();
  await expect(page.locator("[data-home-tools]")).toBeVisible();
  await expect(page.locator("[data-tools-category=make-image]")).toBeVisible();
  await expect(page.locator('[data-tools-category="3d"]')).toBeVisible();
  await expect(page.locator("[data-universes]")).toHaveCount(0);
  await page.goto("/studio#outils/gaming");
  await expect(page.locator("[data-gaming-row]")).toBeVisible();
});
