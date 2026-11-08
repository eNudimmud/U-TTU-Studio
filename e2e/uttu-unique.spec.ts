import { expect, test } from "@playwright/test";

// The workbench, including Cinema and Anime, mounts one send field. Uttu is one control.
// The public guide stays at /guide and is linked from the studio, not from the bar.

const SEND = "[data-barre-input], [data-uttu-input], [data-assistant-input], [data-conversation-dock] textarea";
const PAGES = ["/studio", "/studio?u=cinema#outils", "/studio?u=anime#outils"];
const SIZES = [[390, 844], [844, 390], [1024, 600], [1280, 800]] as const;

test("un seul champ d'envoi", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "viewports are set in the test");
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const url of PAGES) {
      await page.goto(url);
      await expect(page.locator("[data-barre]")).toBeVisible();
      await expect(page.locator(SEND)).toHaveCount(1);
      await expect(page.locator("[data-top-uttu]")).toHaveCount(1);
      await expect(page.locator("[data-chain-uttu], [data-barre-mode=agent], [data-drawer-assistant]")).toHaveCount(0);
      await expect(page.locator("[data-top-guide], [data-tabs] [data-tab=guide]")).toHaveCount(0);
      await expect(page.locator("[data-conversation-dock]")).toHaveCount(0);
      const guide = page.locator("[data-studio-guide]");
      await expect(guide).toBeVisible();
      await expect(guide).toHaveAttribute("href", /\/guide$/);
      const box = await guide.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  }
  await page.goto("/guide");
  await expect(page).toHaveURL(/\/guide$/);
  await expect(page.locator(SEND)).toHaveCount(0);
});
