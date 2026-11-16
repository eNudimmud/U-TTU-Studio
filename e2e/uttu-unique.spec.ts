import { expect, test } from "@playwright/test";
import { simulateComfy } from "./helpers/simulate-comfy";
import { allowSubscribedUniverse } from "./helpers/universe-subscription";

// The workbench, including Cinema and Anime, mounts one send field. Uttu is one control.
// The public guide stays at /guide and is linked from the studio, not from the bar.

const SEND = "[data-sw-ask], [data-uttu-input], [data-assistant-input], [data-conversation-dock] textarea";
const PAGES = ["/studio", "/studio?u=cinema#outils", "/studio?u=anime#outils"];
const SIZES = [[390, 844], [844, 390], [1024, 600], [1280, 800]] as const;

test("un seul champ d'envoi", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "viewports are set in the test");
  await allowSubscribedUniverse(page);
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const url of PAGES) {
      await page.goto(url);
      await expect(page.locator("[data-storyboard-entry]")).toBeVisible();
      await expect(page.locator(SEND)).toHaveCount(0);
      await expect(page.locator("[data-top-uttu]")).toHaveCount(1);
      await expect(page.locator("[data-chain-uttu], [data-barre-mode=agent], [data-drawer-assistant]")).toHaveCount(0);
      await expect(page.locator("[data-conversation-dock]")).toHaveCount(0);
      const guide = page.locator("[data-studio-guide]").filter({ visible: true });
      await expect(guide).toBeVisible();
      await expect(guide).toHaveAttribute("href", /\/guide$/);
      await expect(page.locator("[data-shell-row] [data-studio-guide]")).toHaveCount(0);
      const box = await guide.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  }
  await page.goto("/guide");
  await expect(page).toHaveURL(/\/guide$/);
  await expect(page.locator(SEND)).toHaveCount(0);
});

test("paysage : le titre reste sous la barre et l'accord tient à l'écran", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "viewport is set in the test");
  await simulateComfy(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/studio#outils/tous");
  await page.locator("[data-barre-input]").fill("A quiet quay in the rain, morning light");
  await page.locator("[data-barre-send]").click();
  await expect(page.locator("[data-fil-confirm]")).toBeVisible();
  const fit = await page.evaluate(() => {
    const title = document.querySelector<HTMLElement>("#u-title");
    const bar = document.querySelector<HTMLElement>(".u-top");
    const confirm = document.querySelector<HTMLElement>("[data-fil-confirm]");
    if (!title || !bar || !confirm) return { ok: false };
    const tb = title.getBoundingClientRect();
    const bb = bar.getBoundingClientRect();
    const fb = confirm.getBoundingClientRect();
    const titleHit = document.elementFromPoint(tb.left + tb.width / 2, tb.top + tb.height / 2);
    const confirmHit = document.elementFromPoint(fb.left + fb.width / 2, fb.top + fb.height / 2);
    const clearOfBar = tb.right <= bb.left + 1 || tb.left >= bb.right - 1 || tb.bottom <= bb.top + 1 || tb.top >= bb.bottom - 1;
    return {
      ok: true,
      titleClearOfBar: clearOfBar,
      titleInView: tb.top >= 0 && tb.bottom <= innerHeight,
      confirmInView: fb.top >= 0 && fb.bottom <= innerHeight,
      titleClear: titleHit === title || title.contains(titleHit),
      confirmClear: confirmHit === confirm || confirm.contains(confirmHit),
    };
  });
  expect(fit.ok).toBe(true);
  expect(fit.titleClearOfBar).toBe(true);
  expect(fit.titleInView).toBe(true);
  expect(fit.confirmInView).toBe(true);
  expect(fit.titleClear).toBe(true);
  expect(fit.confirmClear).toBe(true);
});
