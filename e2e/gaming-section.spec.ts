import { expect, test } from "@playwright/test";

test("gaming lists ten tools, marks the subscription one, and loops a placeholder sheet", async ({ page }) => {
  await page.goto("/gaming");
  await expect(page.locator("h1#u-title")).toBeVisible();
  await expect(page.locator("[data-gaming-tool]")).toHaveCount(10);
  await expect(page.locator("[data-billing=gpu]")).toHaveCount(1);
  await expect(page.locator("[data-billing=gpu]")).toHaveAttribute("data-thumb-placeholder", "");
  await expect(page.locator("[data-billing=partner]")).toHaveCount(8);
  await expect(page.locator("[data-billing=mixed]")).toHaveCount(1);
  await expect(page.locator("[data-sprite-preview][data-sprite-placeholder]")).toBeVisible();
  await expect(page.locator("[data-sprite-flag]")).toBeVisible();
  await expect(page.locator("[data-ragdollz-link]")).toHaveAttribute("href", "https://enudimmud.github.io/G-BOY-RagDoll/");
  await expect(page.locator("[data-turnaround-link]")).toHaveAttribute("href", /\/storyboard$/);
  const play = page.locator("[data-sprite-play]");
  const before = await page.locator("[data-sprite-frame]").getAttribute("data-sprite-frame");
  if ((await play.getAttribute("aria-pressed")) !== "true") await play.click();
  await expect.poll(async () => page.locator("[data-sprite-frame]").getAttribute("data-sprite-frame")).not.toBe(before);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("the studio home sits Gaming next to RagDollz", async ({ page }) => {
  await page.goto("/studio");
  const doors = page.locator("[data-game-assets] .u-game-door");
  await expect(doors).toHaveCount(2);
  await expect(page.locator("[data-gaming-entry]")).toHaveAttribute("href", /\/gaming$/);
  await expect(page.locator("[data-ragdollz-link]")).toBeVisible();
  const box = await page.locator("[data-gaming-entry]").boundingBox();
  expect(box && box.height).toBeGreaterThanOrEqual(44);
  expect(box && box.width).toBeGreaterThanOrEqual(44);
});
