import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { openTool } from "./helpers/tools-page";

mkdirSync("test-results/shots", { recursive: true });

// Visitor audit: the BlockOut card (3D & sets), the scout link, and the live Seedance chips.
// The credits build lists them. Nothing here runs a paid job.
test.skip(process.env.NEXT_PUBLIC_GPU_QUEUE === "on", "credits build required");

test("3D & sets lists BlockOut right after scouting, and search finds it", async ({ page }, info) => {
  await page.goto("/studio#outils/3d");
  const card = page.locator("[data-task=render-blockout]");
  await expect(card).toBeVisible();
  await expect(card).toContainText("BlockOut");
  await expect(page.locator("[data-tools-page='3d'] [data-task]").nth(1)).toHaveAttribute("data-task", "render-blockout");
  await expect(card).toContainText(/≈\s+419 crédits estimés/);
  await expect(card.locator("[data-runs=credits]")).toBeVisible();
  expect((await card.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: `test-results/shots/blockout-card-${info.project.name}.png`, fullPage: true });

  await page.locator("[data-tools-search]").fill("blockout");
  await expect(page.locator("[data-tools-results] [data-task=render-blockout]")).toBeVisible();
  await page.screenshot({ path: `test-results/shots/blockout-search-${info.project.name}.png`, fullPage: true });
  await page.locator("[data-tools-search]").fill("3D");
  await expect(page.locator("[data-tools-results] [data-task=render-blockout]")).toBeVisible();
});

test("Scout a location links to the blockout panel", async ({ page }, info) => {
  await page.goto("/studio#outils/3d");
  const scout = page.locator("[data-task=scout]");
  await expect(scout).toContainText("Nano Banana 2.1");
  await expect(scout).toContainText(/≈\s+13 crédits estimés/);
  await expect(scout).not.toContainText("Sans crédits");
  await scout.screenshot({ path: `test-results/shots/scout-card-${info.project.name}.png` });

  await page.goto("/studio#outils/reperage");
  const link = page.locator("[data-blockout-from-scout]");
  await expect(link).toHaveText("Rendre ce plan en vidéo →");
  await expect(link).toHaveAttribute("href", "#outils/vid-blockout");
  const box = await link.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: `test-results/shots/scout-link-${info.project.name}.png`, fullPage: true });
  await link.click();
  await expect(page).toHaveURL(/#outils\/vid-blockout$/);
  await expect(page.locator("[data-blockout-sheet]")).toBeVisible();
});

test("Short film and image to image price the chosen duration and size", async ({ page }, info) => {
  await page.goto("/studio#outils/tous");
  await openTool(page, "storyboard-film");
  const film = page.locator("[data-tool-panel=storyboard-to-video]");
  await expect(film).toBeVisible();
  await expect(film.locator("[data-import-price]")).toHaveText(/≈\s+701 crédits estimés/);
  await film.screenshot({ path: `test-results/shots/short-film-${info.project.name}.png` });
  await expect(film.locator("[data-import-llm]")).toBeVisible();
  await film.locator("[data-import-choice='duration:5']").click();
  await expect(film.locator("[data-import-price]")).toHaveText(/≈\s+352 crédits estimés/);
  for (const key of ["duration", "resolution"]) {
    const chip = film.locator(`[data-import-chips=${key}] button`).first();
    const box = await chip.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }

  await page.goto("/studio#outils/tous");
  await openTool(page, "two-pictures-shot");
  const shot = page.locator("[data-tool-panel=seedance-prompt-video]");
  await expect(shot.locator("[data-import-price]")).toHaveText(/≈\s+1\D*049 crédits estimés/);
  await shot.screenshot({ path: `test-results/shots/image-to-image-${info.project.name}.png` });
  await expect(shot.locator("[data-seedance-faces]")).toBeVisible();
  await expect(shot.locator("[data-import-llm]")).toBeVisible();
  await shot.locator("[data-import-choice='duration:10']").click();
  await expect(shot.locator("[data-import-price]")).toHaveText(/≈\s+701 crédits estimés/);
  await shot.locator("[data-import-choice='resolution:1080p']").click();
  await expect(shot.locator("[data-import-price]")).toHaveText(/≈\s+1\D*723 crédits estimés/);
});
