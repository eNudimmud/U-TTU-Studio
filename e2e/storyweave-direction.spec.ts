import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { simulateComfy } from "./helpers/film2-comfy";
import { simulateDirectionModel } from "./helpers/direction-model";

// Artistic direction in StoryWeave. The text job is simulated. No picture is rendered and no quote appears.

const OUT = "/opt/cursor/artifacts";

const BRIEFS = [
  { id: "restaurant", locale: "fr", text: "Une dispute à voix basse. L'un accuse, l'autre encaisse.", question: /personne qui parle/, choice: "listener", after: /écoute/ },
  { id: "rooftop", locale: "en", text: "She runs across the roof. Someone is behind her.", question: /outside the frame/, choice: "outside", after: /Outside the frame/ },
  { id: "cellar", locale: "de", text: "Im Keller geht das Licht aus. Hinter der Tür ist etwas.", question: /außerhalb/, choice: "outside", after: /Außerhalb/ },
  { id: "bakery", locale: "es", text: "Un plano de producto para una panadería. El pan sale del horno.", question: /objeto/, choice: "macro", after: /objeto/ },
] as const;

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

async function resetVault(page: Page, locale: string) {
  await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open("uttu-coffre", 1);
      open.onupgradeneeded = () => { if (!open.result.objectStoreNames.contains("files")) open.result.createObjectStore("files", { keyPath: "path" }); };
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction("files", "readwrite");
        const store = tx.objectStore("files");
        store.clear();
        const entries = [{ path: ".uttu/projet.json", text: "{\"actif\":\"atelier\"}\n" }, { path: "Projets/atelier/_MOC.md", text: "# Atelier\n" }];
        for (const entry of entries) store.put({ ...entry, updatedAt: Date.now() });
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => reject(tx.error);
      };
    });
  });
  await page.context().addCookies([{ name: "u-ttu-locale", value: locale, url: "http://127.0.0.1:3000" }]);
  await page.evaluate(value => localStorage.setItem("u-ttu-locale", value), locale);
  await page.goto("/storyboard");
  await expect(page.locator("[data-storyweave][data-ready='true']")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("[data-sw-online='true']")).toBeVisible();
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
  const ask = page.locator("[data-sw-ask]");
  await ask.fill(text);
  await page.locator("[data-sw-send]").click();
}

async function capture(page: Page, name: string) {
  if ((page.viewportSize()?.width ?? 0) > 400) return;
  mkdirSync(OUT, { recursive: true });
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" }).catch(() => undefined);
  await page.screenshot({ path: join(OUT, `direction-${name}.png`) });
}

async function closePanel(page: Page) {
  if (await page.locator(".sw-app[data-panel='open']").count()) await page.locator("[data-sw-open-panel]").click();
  await expect(page.locator(".sw-app[data-panel='closed']")).toBeVisible();
}

test("four briefs ask once, then the answer changes the shot", async ({ page }) => {
  test.setTimeout(240_000);
  await openStudio(page);
  for (const brief of BRIEFS) {
    await resetVault(page, brief.locale);
    await say(page, brief.text);
    await expect(page.locator(".sw-u").last()).toContainText(brief.question);
    await expect(page.locator(`[data-sw-quick='${brief.choice}']`)).toBeVisible();
    await expect(page.locator("[data-sw-quote]")).toHaveCount(0);
    await expect(page.locator(".sw-app")).toHaveAttribute("data-quoting", "false");
    if ((page.viewportSize()?.width ?? 0) <= 400) {
      const early = await page.locator("[data-sw-quick], [data-sw-ask], [data-sw-send]").evaluateAll(nodes => nodes.map(node => {
        const box = node.getBoundingClientRect();
        return { min: Math.round(Math.min(box.width, box.height)), label: (node.getAttribute("aria-label") || node.textContent || "").trim().slice(0, 48) };
      }).filter(item => item.min > 0 && item.min < 44));
      expect(early, JSON.stringify(early)).toEqual([]);
    }
    await capture(page, `${brief.id}-question`);

    await page.locator(`[data-sw-quick='${brief.choice}']`).click();
    await expect(page.locator("[data-sw-decisions]")).not.toHaveAttribute("data-sw-decisions", "0", { timeout: 20_000 });
    await expect(page.locator("[data-sw-quote]")).toHaveCount(0);
    await page.locator("[data-sw-open-panel]").click();
    await page.locator("[data-sw-shot='1']").click();
    await expect(page.locator("[data-sw-shot-action]")).toContainText(brief.after);
    await capture(page, `${brief.id}-after`);
    await closePanel(page);
  }
});

test("a sound idea stays on the shot and out of the picture prompt", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "the picture is the 390 px phone");
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await openStudio(page);
  await say(page, BRIEFS[0].text);
  await page.locator("[data-sw-quick='listener']").click();
  await expect(page.locator("[data-sw-decisions]")).not.toHaveAttribute("data-sw-decisions", "0");
  await say(page, "Surprends-moi sur le son.");
  await expect(page.locator(".sw-u").last()).toContainText(/verre/);
  await expect(page.locator("[data-sw-quote]")).toHaveCount(0);
  await page.locator("[data-sw-open-panel]").click();
  await page.locator("[data-sw-shot='1']").click();
  await expect(page.locator("[data-sw-shot-sound]")).toContainText(/verre/);
  await expect(page.locator("[data-sw-shot-action]")).toContainText(/écoute/);
  const choice = page.locator("[data-sw-choice]").filter({ hasText: "verre" });
  await choice.scrollIntoViewIfNeeded();
  await choice.locator("[data-sw-choice-edit]").click();
  await choice.locator("textarea").fill("Un froissement de tissu.");
  await page.locator("[data-sw-choice-save]").click();
  await expect(page.locator("[data-sw-shot-sound]")).toContainText(/froissement/);
  await capture(page, "sound-edit");
});

test("a precise brief decides and does not ask", async ({ page }) => {
  test.setTimeout(120_000);
  await openStudio(page);
  await say(page, "Une dispute à voix basse. On reste sur la personne qui écoute.");
  await expect(page.locator("[data-sw-decisions]")).not.toHaveAttribute("data-sw-decisions", "0", { timeout: 20_000 });
  await expect(page.locator("[data-sw-question]")).toHaveCount(0);
  await expect(page.locator("[data-sw-quote]")).toHaveCount(0);
  await page.locator("[data-sw-open-panel]").click();
  await page.locator("[data-sw-shot='1']").click();
  await expect(page.locator("[data-sw-shot-action]")).toContainText(/écoute/);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
