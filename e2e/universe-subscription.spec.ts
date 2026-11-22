import { mkdirSync } from "node:fs";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { linkComfyKey, mockSubscription } from "./helpers/universe-subscription";

mkdirSync("test-results/shots", { recursive: true });

const LEAD = {
  en: "Cinema and Anime use dedicated GPU models reserved for a Comfy subscription.",
  fr: "Cinéma et Anime utilisent des modèles GPU dédiés, réservés à un abonnement Comfy.",
  de: "Kino und Anime nutzen eigene GPU-Modelle, die einem Comfy-Abo vorbehalten sind.",
  es: "Cine y Anime usan modelos GPU dedicados, reservados a una suscripción de Comfy.",
} as const;

const TOOLS = {
  en: "In Tools, models marked “Credits only” work with credits alone. The others need a Comfy Cloud subscription.",
  fr: "Dans Outils, les modèles « Crédits seuls » fonctionnent avec des crédits seulement. Les autres demandent un abonnement Comfy Cloud.",
  de: "Unter Werkzeuge funktionieren Modelle mit „Nur Credits“ allein mit Credits. Die anderen brauchen ein Comfy-Cloud-Abo.",
  es: "En Herramientas, los modelos «Solo créditos» funcionan solo con créditos. Los demás necesitan una suscripción de Comfy Cloud.",
} as const;

function watchPrompts(page: Page) {
  const prompts: string[] = [];
  page.on("request", request => {
    if (request.method() !== "POST") return;
    if (/\/api\/prompt|\/api\/router\/v2\/models\//.test(request.url())) prompts.push(request.url());
  });
  return prompts;
}

async function openFresh(browser: Browser, locale: keyof typeof LEAD, viewport: { width: number; height: number }) {
  const context = await browser.newContext({
    locale: "en-GB",
    viewport,
    storageState: {
      cookies: [{ name: "u-ttu-locale", value: locale, domain: "127.0.0.1", path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" }],
      origins: [{ origin: "http://127.0.0.1:3000", localStorage: [{ name: "u-ttu-locale", value: locale }] }],
    },
  });
  const page = await context.newPage();
  return { context, page };
}

test("a credits-only account does not open Cinema, and no prompt is sent", async ({ browser }, info) => {
  const { context, page } = await openFresh(browser, "en", info.project.use.viewport ?? { width: 1280, height: 800 });
  const prompts = watchPrompts(page);
  const checks: string[] = [];
  page.on("request", request => {
    if (request.url().includes("/customers/cloud-subscription-status")) checks.push(request.method());
  });
  await linkComfyKey(page);
  await mockSubscription(page, false);
  await page.goto("/studio");
  await page.locator("[data-section=cinema]").click();
  const closed = page.locator("[data-universe-closed]");
  await expect(closed).toBeVisible();
  await expect(closed).toContainText(LEAD.en);
  await expect(closed).toContainText(TOOLS.en);
  await expect(page).not.toHaveURL(/[?&]u=/);
  await expect(page.locator("[data-section=cinema]")).toHaveCount(0);
  await expect(page.locator("[data-standard-model]")).toHaveCount(0);
  await expect(closed.locator("a")).toHaveCount(0);
  const back = closed.locator("[data-universe-closed-back]");
  const box = await back.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(checks).toEqual(["GET"]);
  expect(prompts).toEqual([]);
  const search = page.locator("[data-top-search]");
  if (await search.isVisible()) await search.click();
  else await page.keyboard.press("Control+k");
  await page.locator("[data-palette-place=look]").click();
  await expect(closed).toBeVisible();
  // The palette opens a new document: access must be checked again instead
  // of reusing an account-blind grant from sessionStorage.
  await expect.poll(() => checks).toEqual(["GET", "GET"]);
  expect(prompts).toEqual([]);
  await context.close();
});

test("a visitor who is not signed in sees the same screen, and no prompt is sent", async ({ page }) => {
  const prompts = watchPrompts(page);
  const checks: string[] = [];
  page.on("request", request => {
    if (request.url().includes("cloud-subscription-status")) checks.push(request.method());
  });
  await page.route("**/api/router/customers/cloud-subscription-status", route => {
    if (route.request().method() !== "GET") return route.abort();
    return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ message: "No Authorization header found" }) });
  });
  await page.goto("/studio");
  await page.locator("[data-section=anime]").click();
  await expect(page.locator("[data-universe-closed]")).toBeVisible();
  await expect(page.locator("[data-universe-closed]")).toHaveAttribute("data-universe-closed-reason", "closed");
  await expect(page).not.toHaveURL(/[?&]u=/);
  expect(checks).toEqual(["GET"]);
  expect(prompts).toEqual([]);
});

test("a subscribed account opens Cinema and Anime, and a deep link too", async ({ page }) => {
  const prompts = watchPrompts(page);
  await linkComfyKey(page);
  await mockSubscription(page, true);
  await page.goto("/studio");
  await page.locator("[data-section=cinema]").click();
  await expect(page.locator("[data-universe-closed]")).toHaveCount(0);
  await expect(page).toHaveURL(/[?&]u=cinema/);
  await expect(page.locator("[data-section=cinema]")).toHaveAttribute("aria-pressed", "true");
  await page.goto("/anime");
  await expect(page.locator("[data-universe-closed]")).toHaveCount(0);
  await expect(page).toHaveURL(/[?&]u=anime/);
  await expect(page.locator("[data-section=anime]")).toHaveAttribute("aria-pressed", "true");
  expect(prompts).toEqual([]);
});

test("a reload checks current access instead of restoring an old grant", async ({ page }) => {
  const prompts = watchPrompts(page);
  await linkComfyKey(page);
  await mockSubscription(page, true);
  await page.goto("/studio?u=cinema");
  await expect(page.locator("[data-section=cinema]")).toHaveAttribute("aria-pressed", "true");
  // An old version of the studio may have left this account-blind grant.
  await page.evaluate(() => sessionStorage.setItem("u-ttu-cloud-subscription", JSON.stringify({ state: "subscribed", at: Date.now() })));
  await mockSubscription(page, false);
  await page.reload();
  await expect(page.locator("[data-universe-closed]")).toHaveAttribute("data-universe-closed-reason", "closed");
  await expect(page).not.toHaveURL(/[?&]u=/);
  expect(prompts).toEqual([]);
});

test("a failed check stays closed and offers a retry, still with no prompt", async ({ page }) => {
  const prompts = watchPrompts(page);
  await linkComfyKey(page);
  await mockSubscription(page, "down");
  await page.goto("/studio?u=cinema");
  const closed = page.locator("[data-universe-closed]");
  await expect(closed).toHaveAttribute("data-universe-closed-reason", "retry");
  await expect(closed.locator("[data-universe-closed-retry]")).toBeVisible();
  const again = closed.locator("[data-universe-closed-again]");
  const box = await again.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await again.click();
  await expect(closed).toHaveAttribute("data-universe-closed-reason", "retry");
  expect(prompts).toEqual([]);
});

test("the closed screen is translated in every studio language", async ({ browser }, info) => {
  const viewport = info.project.use.viewport ?? { width: 1280, height: 800 };
  for (const locale of ["en", "fr", "de", "es"] as const) {
    const { context, page } = await openFresh(browser, locale, viewport);
    await linkComfyKey(page);
    await mockSubscription(page, false);
    await page.goto("/studio?u=anime");
    const closed = page.locator("[data-universe-closed]");
    await expect(closed).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", locale === "fr" ? "fr-CH" : locale);
    await expect(closed).toContainText(LEAD[locale]);
    await expect(closed).toContainText(TOOLS[locale]);
    await expect(closed.locator("[data-universe-closed-back]")).toBeVisible();
    if (locale === "en" && viewport.width >= 1000) {
      await page.screenshot({ path: "test-results/shots/universe-closed-desktop.png", fullPage: false });
    }
    if (locale === "en" && viewport.width <= 400) {
      await page.screenshot({ path: "test-results/shots/universe-closed-390.png", fullPage: false });
    }
    await context.close();
  }
});
