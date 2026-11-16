import { expect, test } from "@playwright/test";
import { expectReadableActiveTab } from "./helpers/active-tab-contrast";

test("the glossary opens on Framing · shots; search by alias in any language; detail shows four languages", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/glossary?u=anime");
  const glossary = page.locator("[data-glossary]");
  await expect(glossary).toHaveAttribute("data-universe", "anime");
  await expect(page.locator("[data-glossary-cat]").first()).toHaveAttribute("data-glossary-cat", "framing");
  await expect(page.locator("[data-glossary-cat=framing]")).toHaveAttribute("aria-pressed", "true");
  await expectReadableActiveTab(page.locator("[data-glossary-cat=framing]"));
  await expect(page.locator("[data-framing-card]")).toHaveCount(12);

  await page.locator("[data-glossary-search]").fill("Reißschwenk");
  await expect(page.locator("[data-framing-card]")).toHaveCount(1);
  await expect(page.locator("[data-framing-card=pan] [data-framing-shot=clip]")).toBeVisible();
  const toggle = page.locator("[data-framing-card=pan] [data-framing-play]");
  const box = await toggle.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);

  await page.locator("[data-glossary-search]").fill("plano máster");
  await expect(page.locator("[data-framing-card=wide-shot]")).toBeVisible();
  await page.locator("[data-glossary-copy=wide-shot]").click();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("Change only the camera");
  expect(text).not.toMatch(/\b(woman|man|cart|suitcase|hall|arch|lake|window|floor)\b/i);

  await page.locator("[data-framing-open=wide-shot]").click();
  const detail = page.locator("[data-framing-detail=wide-shot]");
  await expect(detail).toBeVisible();
  await expect(detail.locator("[data-framing-terms] dd")).toHaveCount(4);
  await page.keyboard.press("Escape");
  await expect(detail).toHaveCount(0);

  await page.locator("[data-glossary-cat=anime]").click();
  await expectReadableActiveTab(page.locator("[data-glossary-cat=anime]"));
  await expect(page).toHaveURL(/[?&]cat=anime/);
  await expect(page).toHaveURL(/[?&]u=anime/);
  await expect(page.locator("[data-framing-card]")).toHaveCount(0);
  await page.goto("/glossary?u=cinema&cat=cinema");
  await expect(page.locator("[data-glossary-cat=cinema]")).toHaveAttribute("aria-pressed", "true");
  await expectReadableActiveTab(page.locator("[data-glossary-cat=cinema]"));
});
