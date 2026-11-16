import { expect, test, type Browser, type Page } from "@playwright/test";

// Studio Clair on a phone, as an anonymous visitor (English by default).
// Comfy stays mocked. Nothing is posted and nothing is spent.
const FRESH = { cookies: [], origins: [] };
const LOCALES = ["en", "fr", "de", "es"] as const;
const WIDTHS = [320, 360, 390, 430] as const;

async function openStudio(browser: Browser, locale: (typeof LOCALES)[number], viewport: { width: number; height: number }) {
  const context = await browser.newContext({
    locale: "en-GB",
    viewport,
    storageState: {
      cookies: [{ name: "u-ttu-locale", value: locale, domain: "127.0.0.1", path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" }],
      origins: [{ origin: "http://127.0.0.1:3000", localStorage: [{ name: "u-ttu-locale", value: locale }] }],
    },
  });
  const page = await context.newPage();
  const posts: string[] = [];
  page.on("request", request => {
    if (request.method() === "POST" && /\/api\/prompt|\/api\/router\/v2\/models\//.test(request.url())) posts.push(request.url());
  });
  await page.route(/api\.comfy\.org|fal\.ai/, route => route.abort());
  await page.route("**/api/router/**", route => {
    const url = route.request().url();
    if (route.request().method() !== "GET") return route.abort();
    if (url.includes("cloud-subscription-status")) {
      return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ message: "No Authorization header found" }) });
    }
    if (url.includes("/customers/balance")) return route.fulfill({ json: { amount_micros: 0, currency: "usd" } });
    return route.fulfill({ status: 404, body: "mocked" });
  });
  await page.goto("/studio", { waitUntil: "networkidle" });
  await expect(page.locator("[data-storyboard-entry]")).toBeVisible();
  return { context, page, posts };
}

function overlapArea(a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }) {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return { width: Math.max(0, width), height: Math.max(0, height) };
}

async function boxes(page: Page) {
  const mark = await page.locator(".u-topbar .u-mark").boundingBox();
  const credit = await page.locator(".u-topbar .u-credit").boundingBox();
  expect(mark, "U*TTU mark").toBeTruthy();
  expect(credit, "Credits button").toBeTruthy();
  return { mark: mark!, credit: credit! };
}

test.describe("studio clair on a phone", () => {
  test("the credits button does not cover the U*TTU mark from 320 to 430", async ({ browser }, info) => {
    test.skip(info.project.name !== "mobile", "measured on the 390 phone project");
    for (const locale of LOCALES) {
      for (const width of WIDTHS) {
        const { context, page, posts } = await openStudio(browser, locale, { width, height: 844 });
        const { mark, credit } = await boxes(page);
        const hit = overlapArea(mark, credit);
        expect(hit.width, `${locale} ${width}px`).toBeLessThan(1);
        expect(credit.height, `${locale} credits target`).toBeGreaterThanOrEqual(44);
        expect(credit.width, `${locale} credits target`).toBeGreaterThanOrEqual(44);
        expect(posts, `${locale} ${width}px`).toEqual([]);
        await context.close();
      }
    }
  });

  test("the credits catalogue starts above the tab bar on first paint at 390×844", async ({ browser }, info) => {
    test.skip(info.project.name !== "mobile", "measured on the 390 phone project");
    for (const locale of LOCALES) {
      const { context, page, posts } = await openStudio(browser, locale, { width: 390, height: 844 });
      await page.goto("/studio#outils/tous");
      const place = await page.evaluate(() => {
        const title = document.querySelector<HTMLElement>("#u-title");
        const path = document.querySelector<HTMLElement>("[data-entry-film]");
        const row = document.querySelector<HTMLElement>("[data-credits-space] [data-outils-section] .u-outils-row");
        const tabs = document.querySelector<HTMLElement>(".u-tabs");
        const lead = document.querySelector<HTMLElement>(".u-home-lead");
        if (!title || !path || !row || !tabs || !lead) return null;
        const box = (el: HTMLElement) => {
          const r = el.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
        };
        return {
          title: box(title),
          path: box(path),
          row: box(row),
          tabs: box(tabs),
          lead: box(lead),
          scroll: window.scrollY,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      expect(place, locale).toBeTruthy();
      expect(place!.scroll, locale).toBe(0);
      expect(place!.overflow, locale).toBeLessThanOrEqual(1);
      expect(place!.title.bottom, `${locale} question`).toBeLessThan(place!.tabs.top);
      expect(place!.path.bottom, `${locale} film path`).toBeLessThanOrEqual(place!.tabs.top + 1);
      expect(place!.path.bottom - place!.path.top, `${locale} path target`).toBeGreaterThanOrEqual(44);
      expect(place!.row.top, `${locale} shelves follow the hero`).toBeGreaterThan(place!.lead.top);
      expect(posts, locale).toEqual([]);
      await context.close();
    }
  });
});

test("an anonymous visitor is not subscribed, with no console error and the same closed screen", async ({ browser }) => {
  const context = await browser.newContext({ locale: "en-GB", viewport: { width: 390, height: 844 }, storageState: FRESH });
  const page = await context.newPage();
  const errors: string[] = [];
  const posts: string[] = [];
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (request.method() === "POST" && /\/api\/prompt|\/api\/router\//.test(request.url())) posts.push(request.url());
  });
  await page.route(/api\.comfy\.org|fal\.ai/, route => route.abort());
  await page.goto("/studio");
  await page.locator("[data-section=anime]").click();
  const closed = page.locator("[data-universe-closed]");
  await expect(closed).toBeVisible();
  await expect(closed).toHaveAttribute("data-universe-closed-reason", "closed");
  await expect(page).not.toHaveURL(/[?&]u=/);
  await expect(closed.locator("a")).toHaveCount(0);
  expect(errors.filter(line => /401|cloud-subscription-status|Unauthorized/i.test(line))).toEqual([]);
  expect(posts).toEqual([]);
  await context.close();
});
