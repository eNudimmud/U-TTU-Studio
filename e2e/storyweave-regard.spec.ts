import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { simulateComfy } from "./helpers/film2-comfy";
import { simulateDirectionModel } from "./helpers/direction-model";

// A film-wide gaze preference appears only after the creator says yes. No render is launched.

const OUT = "/opt/cursor/artifacts";

async function seedProject(page: Page) {
  await page.evaluate(async () => {
    const entries = [{ path: ".uttu/projet.json", text: "{\"actif\":\"atelier\"}\n" }, { path: "Projets/atelier/_MOC.md", text: "# Atelier\n" }];
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open("uttu-coffre", 1);
      open.onupgradeneeded = () => { if (!open.result.objectStoreNames.contains("files")) open.result.createObjectStore("files", { keyPath: "path" }); };
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction("files", "readwrite");
        for (const entry of entries) tx.objectStore("files").put({ ...entry, updatedAt: Date.now() });
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => reject(tx.error);
      };
    });
  });
}

async function openStudio(page: Page) {
  await simulateComfy(page);
  await simulateDirectionModel(page);
  await page.goto("/storyboard");
  await expect(page.locator("[data-storyweave][data-ready='true']")).toBeVisible({ timeout: 60_000 });
  await seedProject(page);
  await page.goto("/storyboard");
  await expect(page.locator("[data-storyweave][data-ready='true']")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("[data-sw-online='true']")).toBeVisible({ timeout: 30_000 });
}

async function say(page: Page, text: string) {
  await page.locator("[data-sw-ask]").fill(text);
  await page.locator("[data-sw-send]").click();
}

test("two listening choices can become a film preference", async ({ page }) => {
  test.setTimeout(180_000);
  await openStudio(page);

  await say(page, "Une dispute à voix basse au restaurant. L'un parle, l'autre encaisse.");
  await expect(page.locator("[data-sw-quick='listener']")).toBeVisible();
  await page.locator("[data-sw-quick='listener']").click();
  await expect(page.locator(".sw-u").last()).toContainText(/écoute/);
  await expect(page.locator("[data-sw-quick='yes']")).toHaveCount(0);
  await expect(page.locator("[data-sw-quote]")).toHaveCount(0);

  await say(page, "Au café, le dialogue reprend.");
  await expect(page.locator("[data-sw-quick='listener']")).toBeVisible();
  await page.locator("[data-sw-quick='listener']").click();
  await expect(page.locator(".sw-u").last()).toContainText(/deux choix précédents/);
  await expect(page.locator("[data-sw-quick='yes']")).toBeVisible();
  await expect(page.locator("[data-sw-quick='no']")).toBeVisible();
  if ((page.viewportSize()?.width ?? 0) <= 400) {
    mkdirSync(OUT, { recursive: true });
    await page.screenshot({ path: join(OUT, "regard-question.png") });
  }

  await page.locator("[data-sw-quick='yes']").click();
  await expect(page.locator(".sw-u").last()).toContainText(/pour ce film/);
  await page.locator("[data-sw-open-panel]").click();
  await page.locator("[data-sw-shot='1']").click();
  await expect(page.locator("[data-sw-choice]").filter({ hasText: "Tout le film" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  if ((page.viewportSize()?.width ?? 0) <= 400) {
    await page.locator("[data-sw-choice]").filter({ hasText: "Tout le film" }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(OUT, "regard-preference.png") });
  }
});
