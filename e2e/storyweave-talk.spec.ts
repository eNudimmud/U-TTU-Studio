import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { simulateComfy } from "./helpers/film2-comfy";

// A greeting on an empty StoryWeave board, Comfy simulated. No quote, no POST, no spend.
// The film line that follows still reaches the quote and stops there.

const TALK = "Hi. Describe a shot, a change, or the film in one sentence. I prepare the quote, and nothing is sent without your OK.";
const FAILED = /could not read that/i;

async function openOnline(page: import("@playwright/test").Page) {
  await page.addInitScript(() => localStorage.setItem("u-ttu-locale", "en"));
  await page.context().addCookies([{ name: "u-ttu-locale", value: "en", url: "http://127.0.0.1:3000" }]);
  await simulateComfy(page);
  const posts: string[] = [];
  page.on("request", request => {
    if (request.method() === "POST" && /\/api\/prompt|studio-agent\/chat|fal\.ai|cloud\.comfy\.org/i.test(request.url())) posts.push(request.url());
  });
  await page.goto("/storyboard");
  await expect(page.locator("[data-storyweave][data-storyboard-gate='open']")).toBeVisible({ timeout: 60_000 });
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
  await page.goto("/storyboard?storyboard=sw");
  await expect(page.locator("[data-storyweave][data-ready='true']")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("[data-sw-online='true']")).toBeVisible({ timeout: 30_000 });
  return posts;
}

test("a greeting and a question are answered, and a film line still quotes", async ({ page }, info) => {
  test.setTimeout(120_000);
  const posts = await openOnline(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const ask = page.locator("[data-sw-ask]");
  await ask.fill("Salut Uttu");
  await page.locator("[data-sw-send]").click();
  await expect(page.locator(".sw-you")).toHaveText("Salut Uttu");
  await expect(page.locator(".sw-u").last()).toContainText(TALK);
  await expect(page.locator(".sw-app")).not.toContainText(FAILED);
  await expect(page.locator("[data-sw-quote]")).toHaveCount(0);
  await expect(page.locator("[data-sw-thinking]")).toHaveCount(0);
  expect(posts, "a greeting posts nothing").toEqual([]);
  mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/storyweave-salut-390.png" });
  await page.screenshot({ path: join("test-results", `storyweave-talk-${info.project.name}-390.png`) });

  await ask.fill("Who are you?");
  await page.locator("[data-sw-send]").click();
  await expect(page.locator(".sw-u")).toHaveCount(2);
  await expect(page.locator(".sw-u").last()).toContainText("Describe a shot");
  await expect(page.locator("[data-sw-quote]")).toHaveCount(0);
  expect(posts, "a question posts nothing").toEqual([]);

  if (info.project.name === "desktop") await page.setViewportSize({ width: 1280, height: 800 });
  await ask.fill("A quiet walk at night, one line at the gate.");
  await page.locator("[data-sw-send]").click();
  await expect(page.locator("[data-sw-quote]")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(".sw-app")).not.toContainText(FAILED);
  expect(posts, "the quote is prepared locally").toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
