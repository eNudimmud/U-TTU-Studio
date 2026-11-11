import { expect, test, type Page } from "@playwright/test";
import { allowSubscribedUniverse } from "./helpers/universe-subscription";

const paused = (page: Page, id: string) => page.locator(`[data-framing-card=${id}] video`).evaluate(v => (v as HTMLVideoElement).paused);

for (const universe of ["cinema", "anime"] as const) {
  test(`${universe}: a camera move plays as a muted loop in view, a framing stays a still, no layout shift`, async ({ page }) => {
    await page.goto(`/glossary?u=${universe}`);
    await page.locator("[data-glossary-search]").fill("dolly zoom");
    const card = page.locator("[data-framing-card=dolly-zoom]");
    await expect(card.locator("[data-framing-shot=clip]")).toBeVisible();
    const video = card.locator("video");
    await expect(video).toHaveJSProperty("muted", true);
    await expect(video).toHaveJSProperty("loop", true);
    await expect(video).toHaveAttribute("poster", /dolly-zoom-poster\.webp$/);
    await card.locator("[data-framing-shot]").scrollIntoViewIfNeeded();
    const before = await card.locator("[data-framing-shot]").boundingBox();
    await expect.poll(() => paused(page, "dolly-zoom"), { timeout: 15_000 }).toBe(false);
    await expect.poll(() => video.evaluate(v => (v as HTMLVideoElement).currentTime), { timeout: 15_000 }).toBeGreaterThan(0.3);
    const after = await card.locator("[data-framing-shot]").boundingBox();
    expect(Math.abs((after?.height ?? 0) - (before?.height ?? 0))).toBeLessThan(1);
    expect(Math.abs((after?.width ?? 0) / (after?.height ?? 1) - 16 / 9)).toBeLessThan(0.02);

    await card.locator("[data-framing-play]").click();
    await expect.poll(() => paused(page, "dolly-zoom")).toBe(true);
    await expect(card.locator("[data-framing-play]")).toHaveAttribute("aria-label", /Play|Lire|Abspielen|Reproducir/);

    await page.locator("[data-glossary-search]").fill("dutch");
    await expect(page.locator("[data-framing-card=dutch-angle] [data-framing-shot=single] img")).toBeVisible();
    await expect(page.locator("[data-framing-card=dutch-angle] video")).toHaveCount(0);
  });
}

test("reduced motion: the poster shows, nothing plays until asked", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/glossary?u=cinema");
  await page.locator("[data-glossary-search]").fill("pan");
  const card = page.locator("[data-framing-card=pan]");
  await expect(card.locator("video")).toBeVisible();
  await page.waitForTimeout(1500);
  expect(await paused(page, "pan")).toBe(true);
  await card.locator("[data-framing-play]").click();
  await expect.poll(() => paused(page, "pan"), { timeout: 15_000 }).toBe(false);
  await context.close();
});

test("the detail sheet and the in-studio library show the same loop", async ({ page }) => {
  await page.goto("/glossary?u=anime");
  await page.locator("[data-glossary-search]").fill("rack focus");
  await page.locator("[data-framing-open=rack-focus]").click();
  const detail = page.locator("[data-framing-detail=rack-focus]");
  await expect(detail.locator("[data-framing-shot=clip] video source[type='video/mp4']")).toHaveAttribute("src", /rack-focus\.mp4$/);
  await expect.poll(() => detail.locator("video").evaluate(v => !(v as HTMLVideoElement).paused), { timeout: 15_000 }).toBe(true);
});

for (const universe of ["cinema", "anime"] as const) {
  test(`in the studio library sheet (${universe}) a move card plays its loop too`, async ({ page }) => {
    await allowSubscribedUniverse(page);
    await page.goto(`/studio?u=${universe}`);
    await page.locator("[data-topbar] [data-promptotheque]").click();
    const sheet = page.locator("[data-library-sheet]");
    await expect(sheet).toBeVisible();
    await sheet.locator(".ps-library-search input").fill("tracking");
    const card = sheet.locator("[data-framing-card=tracking]");
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator("[data-framing-shot=clip] video")).toBeVisible();
    await expect.poll(() => card.locator("video").evaluate(v => !(v as HTMLVideoElement).paused), { timeout: 15_000 }).toBe(true);
  });
}
