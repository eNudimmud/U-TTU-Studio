import { expect, test, type Page } from "@playwright/test";

/** True when the center of `sel` is covered by the sticky header or the tab bar. */
async function coveredByChrome(page: Page, sel: string) {
  return page.evaluate(selector => {
    const el = document.querySelector<HTMLElement>(selector);
    if (!el || el.offsetParent === null) return { covered: true, reason: "missing" };
    const r = el.getBoundingClientRect();
    const x = Math.round(r.left + r.width / 2);
    const y = Math.round(r.top + r.height / 2);
    const hit = document.elementFromPoint(x, y);
    if (!hit) return { covered: true, reason: "no-hit", x, y };
    if (el === hit || el.contains(hit) || hit.contains(el)) return { covered: false, reason: "ok", x, y };
    const chrome = hit.closest(".u-top, .u-tabs, .u-chain");
    return { covered: Boolean(chrome), reason: chrome ? "chrome" : "other", tag: (hit as HTMLElement).className?.toString().slice(0, 40), x, y };
  }, sel);
}

async function lastMainVisible(page: Page) {
  return page.evaluate(() => {
    const main = document.querySelector("main") ?? document.querySelector(".u-main");
    if (!main) return null;
    const nodes = [...main.querySelectorAll<HTMLElement>("a, button, h2")].filter(n => n.offsetParent !== null);
    const last = nodes.at(-1);
    if (!last) return null;
    // Instant: global scroll-behavior:smooth would leave the check mid-animation under the tabs.
    last.scrollIntoView({ block: "end", behavior: "instant" });
    const r = last.getBoundingClientRect();
    const x = Math.round(Math.min(window.innerWidth - 4, Math.max(4, r.left + r.width / 2)));
    const y = Math.round(Math.min(window.innerHeight - 4, Math.max(4, r.top + r.height / 2)));
    const hit = document.elementFromPoint(x, y);
    const tabs = document.querySelector(".u-tabs");
    const underTabs = Boolean(tabs && hit && (tabs === hit || tabs.contains(hit)));
    return { underTabs, y, tabsTop: tabs?.getBoundingClientRect().top ?? null, label: (last.getAttribute("aria-label") || last.textContent || "").trim().slice(0, 40) };
  });
}

for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }] as const) {
  test(`chrome mobile ${viewport.width}×${viewport.height} : bas de la page Outils hors header/tabs`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/studio/legacy#outils/tous");
    await expect(page.locator("[data-studio-entry][data-tous]:not([data-early])")).toBeVisible();
    const foot = await lastMainVisible(page);
    expect(foot?.underTabs).toBeFalsy();
  });
}
