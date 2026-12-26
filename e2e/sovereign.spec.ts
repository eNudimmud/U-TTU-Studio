import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("the guide works without a key and the retired service has no entry point", async ({ page, request }) => {
  await page.route("**/api/generate", route => route.fulfill({ json: { local: true, configured: false } }));
  await page.goto("/studio");
  await page.getByRole("button", { name: "Configurer la clé" }).click();
  const guide = page.getByRole("dialog");
  await expect(guide).toContainText("BFL_API_KEY");
  await guide.getByRole("button", { name: "Hermes MCP" }).click();
  await expect(guide).toContainText("hermes mcp add bfl");
  await page.keyboard.press("Escape");
  await expect(guide).toHaveCount(0);
  for (const path of ["/comfy-embed", "/api/prompt", "/api/router", "/api/view", "/studio-agent/chat", "/storyboard", "/login"]) {
    expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(404);
  }
  expect((await request.post("/api/prompt", { data: {} })).status()).toBe(404);
});

test("each space keeps its own prompt and unavailable cards cannot trigger a fallback", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Clé détectée")).toBeVisible();
  await page.locator("#prompt").fill("Scène cinéma");
  await page.getByRole("button", { name: "Anime", exact: true }).click();
  await page.locator("#model").selectOption("kling45");
  await expect(page.getByText(/API bêta/)).toBeVisible();
  await page.getByRole("button", { name: "3D", exact: true }).click();
  await page.locator("#model").selectOption("trellis");
  await expect(page.getByText("Local", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Générer une image" })).toHaveCount(0);
  await page.getByRole("button", { name: "Cinéma", exact: true }).click();
  await expect(page.locator("#prompt")).toHaveValue("Scène cinéma");
  await page.reload();
  await expect(page.locator("#prompt")).toHaveValue("Scène cinéma");
});

test("edit a library suggestion, cancel, confirm once and download the fixture through Next", async ({ page }) => {
  let submissions = 0;
  const external: string[] = [];
  page.on("request", r => {
    if (r.url().endsWith("/api/generate") && r.method() === "POST") submissions++;
    if (r.url().startsWith("http") && !r.url().startsWith("http://127.0.0.1:3108/")) external.push(r.url());
  });
  await page.goto("/");
  await expect(page.getByText("Clé détectée")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator("#prompt").fill("Un bateau sur le lac.");
  if (await page.locator(".open-library").isVisible()) await page.locator(".open-library").click();
  const tiles = page.locator(".grid:visible .tile");
  await expect(tiles.first()).toBeVisible();
  const rowGap = await tiles.evaluateAll(items => items[2].getBoundingClientRect().top - items[0].getBoundingClientRect().bottom);
  expect(rowGap).toBeGreaterThanOrEqual(0);
  await page.getByRole("searchbox").fill("plan d'ensemble");
  await page.getByRole("button", { name: "Ajouter · Plan d'ensemble", exact: true }).click();
  await expect(page.locator("#prompt")).toHaveValue(/Un bateau sur le lac\.\nWide shot:/);
  await page.getByRole("button", { name: "Quality" }).click();
  await page.getByRole("button", { name: "3:2" }).click();
  const generate = page.getByRole("button", { name: "Générer une image" });
  await generate.click();
  await expect(page.getByRole("dialog")).toContainText("0,030 USD");
  await page.getByRole("button", { name: "Annuler" }).click();
  expect(submissions).toBe(0);
  await generate.click();
  await page.getByRole("button", { name: /Confirmer ·/ }).dblclick();
  const link = page.getByRole("link", { name: "Télécharger le PNG" });
  await expect(link).toBeVisible();
  const event = page.waitForEvent("download");
  await link.click();
  const file = await event;
  expect(await readFile(await file.path())).toEqual(await readFile("public/brand/icon-v3-192.png"));
  expect(submissions).toBe(1);
  expect(external).toEqual([]);
  await page.locator("#prompt").fill("refus de test");
  await generate.click();
  await page.getByRole("button", { name: /Confirmer ·/ }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Solde BFL insuffisant");
  expect(submissions).toBe(2);
  await expect(link).toBeVisible();
});
