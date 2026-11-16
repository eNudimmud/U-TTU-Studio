import { test, expect } from '@playwright/test';
import { STORYBOARD_CLOSED } from '../src/app/storyboard/closed';

// The studio home is a neutral canvas. It does not preload a stock wallpaper. Tool thumbs stay sized.
test('/studio/legacy does not preload a stock wallpaper, and tool thumbs stay sized', async ({ page, request }) => {
  const html = await (await request.get('/studio/legacy')).text();
  expect(html).not.toMatch(/<link[^>]*decor-quai-nuit/);
  expect(html).not.toMatch(/data-entry-hero/);
  expect(await (await request.get('/studio/legacy?step=prise')).text()).not.toMatch(/<link[^>]*decor-quai-nuit/);

  await page.goto('/studio/legacy');
  await expect(page.locator('[data-entry-hero]')).toHaveCount(0);
  await expect(page.locator('[data-storyboard-entry]')).toBeVisible();
  await expect(page.locator('[data-home-canvas]')).toHaveCount(0);
  await expect(page.locator('[data-picture-shelf]')).toHaveCount(0);

  await page.goto('/studio/legacy#outils/tous');
  const thumbs = page.locator('.u-outil-thumb img');
  await expect(thumbs.first()).toBeVisible();
  await thumbs.first().scrollIntoViewIfNeeded();
  await expect.poll(() => thumbs.first().evaluate((img: HTMLImageElement) => img.currentSrc)).not.toBe('');
  const heavy = await thumbs.evaluateAll(list => list.filter(img => (img as HTMLImageElement).currentSrc && (img as HTMLImageElement).getBoundingClientRect().width * devicePixelRatio <= 640 && /@2x/.test((img as HTMLImageElement).currentSrc)).length);
  expect(heavy).toBe(0);
});

test("accueil: the hero picture is in the HTML at high priority", async ({ page, request }) => {
  // The landing mockup replaced the five-slide show with one picture. That picture is the LCP.
  const html = await (await request.get("/")).text();
  const hero = (html.match(/<img[^>]*uttu-fiche-1920[^>]*>/) ?? [""])[0];
  expect(hero, "hero image in the server HTML").toMatch(/fetchPriority="high"|fetchpriority="high"/i);
  await page.goto("/");
  const img = page.locator("[data-hero] > picture > img");
  await expect(img).toHaveCount(1);
  await expect(img).toHaveAttribute("fetchpriority", "high");
});

test("perf/lcp: the storyboard paints from the server HTML, and the studio's card pictures wait for the load", async ({ page, request }) => {
  const board = await (await request.get("/storyboard")).text();
  if (STORYBOARD_CLOSED) {
    expect(board).toMatch(/data-storyboard-holding/);
    expect(board).toMatch(/data-storyboard-gate="closed"/);
    expect(board).toMatch(/uttu-portrait\.webp/);
    expect(board).not.toMatch(/data-u11/);
  } else {
    expect(board).toMatch(/data-storyweave/);
    expect(board).toMatch(/data-storyboard-gate="open"/);
    expect(board).not.toMatch(/data-storyboard-holding/);
    expect(board).not.toMatch(/data-u11/);
    expect(board).not.toMatch(/is coming/);
  }
  expect(board).toMatch(/name="theme-color" content="#0f0f11"/);
  const studio = await (await request.get("/studio/legacy")).text();
  expect(studio).not.toMatch(/<img[^>]*src="[^"]*\/exemples\/vignettes\//);
  await page.goto("/studio/legacy#outils/tous");
  await expect(page.locator(".u-outil-thumb img").first()).toHaveAttribute("src", /\/exemples\/vignettes\/[a-z0-9-]+\.webp$/, { timeout: 20_000 });
});
