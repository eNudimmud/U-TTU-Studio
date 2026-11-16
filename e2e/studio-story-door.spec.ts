import { expect, test } from "@playwright/test";

test("the Story tab is a door to /storyboard, and the board itself stays on that route", async ({ page }) => {
  await page.goto("/studio");
  await expect(page.locator(".u-app")).toHaveAttribute("data-home", "story");
  const door = page.locator("[data-storyboard-entry]");
  await expect(door).toBeVisible();
  await expect(page.locator("[data-home-weave], [data-storyweave], [data-sw-ask]")).toHaveCount(0);
  await expect(page.locator("[data-picture-shelf], [data-home-ragdollz], [data-home-gaming]")).toHaveCount(0);
  await expect(page.locator("[data-entry-link]")).toBeVisible();
  await expect(page.locator("[data-universes]")).toBeVisible();
  const open = door.locator("a.u-primary");
  await expect(open).toBeVisible();
  await expect(open).toHaveAttribute("href", /\/storyboard$/);
  const box = await open.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  expect(box!.width).toBeGreaterThanOrEqual(44);
  const contrast = await open.evaluate((el) => {
    const style = getComputedStyle(el);
    const parse = (value: string) => {
      const m = value.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/);
      return m ? [Number(m[1]), Number(m[2]), Number(m[3])] as const : [0, 0, 0] as const;
    };
    const lin = (v: number) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    const lum = (c: readonly [number, number, number]) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    const fg = lum(parse(style.color));
    const bg = lum(parse(style.backgroundColor));
    const [hi, lo] = fg > bg ? [fg, bg] : [bg, fg];
    return { ratio: (hi + 0.05) / (lo + 0.05), color: style.color, backgroundColor: style.backgroundColor };
  });
  expect(contrast.ratio, `door CTA ${contrast.color} on ${contrast.backgroundColor}`).toBeGreaterThanOrEqual(4.5);

  await open.click();
  await expect(page).toHaveURL(/\/storyboard/);
  await expect(page.locator('[data-storyweave][data-storyboard-gate="open"]')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("[data-sw-ask]")).toBeVisible();
  await expect(page.locator("[data-sw-alpha]").first()).toHaveText("Alpha");
});

test("/storyboard still mounts StoryWeave when opened directly", async ({ page }) => {
  await page.goto("/storyboard");
  await expect(page.locator('[data-storyweave][data-storyboard-gate="open"]')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("[data-sw-ask]")).toBeVisible();
  const box = await page.locator("[data-sw-ask]").boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
});
