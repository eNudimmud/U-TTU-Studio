import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { simulateComfy } from "./helpers/film2-comfy";

// Artistic direction in StoryWeave. No render is launched. The agent is never asked
// while a decision is being settled: the cut changes on this device.

const OUT = "/opt/cursor/artifacts";
const AMBIGUOUS = "Dans le train, elle reconnaît quelqu’un et se fige.";
const VISUAL = "Seulement sa réaction. On découvrira que c’est son frère à la gare.";
const PRECISE = "Dans le train, elle reconnaît quelqu’un et se fige. On ne voit que sa réaction. On découvre que c’est son frère à la gare.";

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

test("StoryWeave asks, then the answer changes the cut, on a phone", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "the six pictures are the 390 px phone");
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await openStudio(page);

  await say(page, AMBIGUOUS);
  await expect(page.locator(".sw-u").last()).toContainText(/spectateur/);
  await expect(page.locator("[data-sw-quick='reaction']")).toBeVisible();
  await expect(page.locator("[data-sw-quick='together']")).toBeVisible();
  await expect(page.locator("[data-sw-quote]")).toHaveCount(0);
  const early = await page.locator("[data-sw-quick], [data-sw-ask], [data-sw-send]").evaluateAll(nodes => nodes.map(node => {
    const box = node.getBoundingClientRect();
    return { min: Math.round(Math.min(box.width, box.height)), label: (node.getAttribute("aria-label") || node.textContent || "").trim().slice(0, 48) };
  }).filter(item => item.min > 0 && item.min < 44));
  expect(early, JSON.stringify(early)).toEqual([]);
  await capture(page, "1-question");

  await page.locator("[data-sw-quick='reaction']").click();
  await expect(page.locator("[data-sw-decisions]")).not.toHaveAttribute("data-sw-decisions", "0", { timeout: 20_000 });
  await expect(page.locator(".sw-u").last()).toContainText(/wagon/);
  await page.locator("[data-sw-open-panel]").click();
  await page.locator("[data-sw-shot='1']").click();
  await expect(page.locator("[data-sw-shot-action]")).toContainText(/contrechamp/);
  await capture(page, "1-after");
  await closePanel(page);

  await say(page, VISUAL);
  await expect(page.locator(".sw-u").last()).toContainText(/gare/);
  await expect(page.locator("[data-sw-quote]")).toHaveCount(0);

  await say(page, "Surprends-moi sur le son");
  await expect(page.locator(".sw-u").last()).toContainText(/annonce/);
  await page.locator("[data-sw-open-panel]").click();
  await page.locator("[data-sw-shot='1']").click();
  await expect(page.locator("[data-sw-shot-sound]")).toContainText(/annonce/);
  await capture(page, "3-sound");
  await closePanel(page);

  await say(page, "Finalement, montre son frère dans le reflet.");
  await expect(page.locator(".sw-u").last()).toContainText(/gare/);
  await page.locator("[data-sw-open-panel]").click();
  await page.locator("[data-sw-shot='1']").click();
  await expect(page.locator("[data-sw-shot-action]")).toContainText(/reflet/);
  await capture(page, "4-reflect");
  await closePanel(page);

  await page.reload();
  await expect(page.locator("[data-storyweave][data-ready='true']")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("[data-sw-decisions]")).not.toHaveAttribute("data-sw-decisions", "0", { timeout: 20_000 });
  await page.locator("[data-sw-open-panel]").click();
  await page.locator("[data-sw-shot='1']").click();
  await expect(page.locator("[data-sw-shot-action]")).toContainText(/reflet/);
  await capture(page, "5-reopen");

  await expect(page.locator("[data-sw-choices]").first()).toBeVisible();
  const choice = page.locator("[data-sw-choice]").filter({ hasText: "annonce" });
  await choice.scrollIntoViewIfNeeded();
  await choice.locator("[data-sw-choice-edit]").click();
  const field = choice.locator("textarea");
  await field.fill("Un silence, puis le frein du train.");
  await page.locator("[data-sw-choice-save]").click();
  await expect(page.locator("[data-sw-choice]").filter({ hasText: "silence" })).toBeVisible();
  await expect(page.locator("[data-sw-shot-sound]")).toContainText(/silence/);
  const late = await page.locator("[data-sw-choice-edit], [data-sw-choice-remove]").evaluateAll(nodes => nodes.map(node => {
    const box = node.getBoundingClientRect();
    return { min: Math.round(Math.min(box.width, box.height)), label: (node.textContent || "").trim().slice(0, 48) };
  }).filter(item => item.min > 0 && item.min < 44));
  expect(late, JSON.stringify(late)).toEqual([]);
  await capture(page, "6-edit");
});

test("a precise brief skips the question", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "one phone picture");
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await openStudio(page);
  await say(page, PRECISE);
  await expect(page.locator("[data-sw-decisions]")).not.toHaveAttribute("data-sw-decisions", "0", { timeout: 20_000 });
  await expect(page.locator("[data-sw-question]")).toHaveCount(0);
  await expect(page.locator(".sw-u").last()).not.toContainText(/spectateur/);
  await page.locator("[data-sw-open-panel]").click();
  await page.locator("[data-sw-shot='1']").click();
  await expect(page.locator("[data-sw-shot-action]")).toContainText(/contrechamp/);
  await capture(page, "2-precise");
});

test("the same question fits a wide window", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "wide window");
  test.setTimeout(120_000);
  await openStudio(page);
  await say(page, AMBIGUOUS);
  await expect(page.locator("[data-sw-quick='reaction']")).toBeVisible();
  await expect(page.locator("[data-sw-quote]")).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
