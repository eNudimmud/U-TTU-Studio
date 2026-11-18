import { expect, test } from "@playwright/test";

// D1 (17/11): Montage is a standalone tool. No step before it (« + new shot » to PRISE),
// none after it (« Next: Finish »), no pipeline tool strip, no door to StoryWeave.
test("the Montage tool stands alone: no previous or next step, no StoryWeave link", async ({ page }) => {
  await page.goto("/studio#outils/montage");
  const tool = page.locator("[data-film-montage]");
  await expect(tool).toBeVisible({ timeout: 60_000 });
  await expect(tool.locator("[data-fm-exporter]")).toBeVisible();
  await expect(page.locator("[data-fm-next], .u-fm-bin-plus, [data-step-tools]")).toHaveCount(0);
  await expect(tool.locator('a[href*="storyboard"], a[href*="#prise"], a[href*="#finaliser"]')).toHaveCount(0);
  const box = await tool.locator("[data-fm-exporter]").boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
});
