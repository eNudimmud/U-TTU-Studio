import { expect, test } from "@playwright/test";
import { CATEGORIES } from "../src/lib/outils/categories";

// Tools v2: /guide/tools left the Guide (Tools is the one catalogue). The Guide keeps « How to read a sheet ».

test("/guide/tools redirects to Tools", async ({ page }) => {
  await page.goto("/guide/tools");
  await expect(page).toHaveURL(/\/studio#outils\/tous$/);
  await expect(page.locator("[data-tools-page]")).toBeVisible();
});

test("the Guide explains how to read a sheet and links to the six categories", async ({ page }) => {
  await page.goto("/guide");
  await expect(page.locator('a[href$="/guide/tools"]')).toHaveCount(0);
  const section = page.locator("#sheet");
  await expect(section.getByRole("heading", { level: 2 })).toHaveText("Comment lire une fiche");
  await expect(section).toContainText("≈ X crédits estimés");
  const links = section.locator(".g-cats a");
  await expect(links).toHaveCount(CATEGORIES.length);
  for (const [i, id] of CATEGORIES.entries()) {
    await expect(links.nth(i)).toHaveAttribute("href", `/studio#outils/${id}`);
    expect((await links.nth(i).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await page.locator(".g-tabs a").nth(1).click();
  await expect(page).toHaveURL(/\/studio#outils\/tous$/);
});

test("the Guide contents highlight the section an anchor jump lands on", async ({ page }) => {
  await page.goto("/guide");
  for (const id of ["costs", "look", "faq", "sheet", "start"]) {
    await page.locator(`.g-toc a[href="#${id}"]`).click();
    await expect(page.locator('.g-toc a[aria-current="true"]')).toHaveAttribute("href", `#${id}`);
  }
  // The sticky bar itself is never masked: only its row of tabs fades, so the page never shows through it.
  const bar = await page.locator(".g-toc").evaluate(el => { const s = getComputedStyle(el); return { mask: s.maskImage || s.webkitMaskImage, bg: s.backgroundColor }; });
  expect(bar.mask).toBe("none");
  expect(bar.bg).not.toMatch(/rgba\(.*, 0\)|transparent/);
});
