import { test, expect, type Page } from "@playwright/test";
import { simulateComfy } from "./helpers/simulate-comfy";
import { openAssistant } from "./helpers/top-bar";

// F10 · Uttu is never stuck open: Escape closes it and gives the keyboard back to the U*TTU button,
// and on a phone, tablet or laptop (panel floating over the studio) a press outside closes it while
// that press still does its job, e.g. a tap on a tool card opens the tool. Nothing is sent, 0 credit.
const panel = (page: Page) => page.locator("[data-assistant-panel]");
const open = async (page: Page) => {
  await page.locator("[data-top-uttu]").filter({ visible: true }).first().click();
  await expect(panel(page)).toBeVisible();
};

test("Escape closes Uttu and returns focus to the U*TTU button", async ({ page }) => {
  await simulateComfy(page);
  // The U*TTU button sits in the creation page's top bar; the film opens Uttu from its menu.
  await page.goto("/studio/legacy");
  // The home is a client tree. Wait until it is interactive so the click is not lost before hydration.
  // The Story tab is a door to /storyboard; the board's ask field no longer lives here.
  await expect(page.locator("[data-storyboard-entry]")).toBeVisible();
  await page.waitForFunction(() => [...document.querySelectorAll("[data-top-uttu], [data-chain-uttu]")].some(node => Object.keys(node).some(key => key.startsWith("__reactProps"))));
  await open(page);
  await panel(page).locator("h2").click();
  await expect(panel(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  const uttu = page.locator("[data-top-uttu]").filter({ visible: true }).first();
  await expect(uttu).toBeFocused();
  await expect(uttu).toHaveAttribute("aria-expanded", "false");
});

/** First Tools category tile whose centre is really on top (not under Uttu's panel or the bars). */
async function cardOutsidePanel(page: Page) {
  for (const card of await page.locator("button[data-tools-category]").all()) {
    if (!(await card.isVisible())) continue;
    const free = await card.evaluate(node => {
      // Top of the scroll area: a phone sheet covers the lower half of the screen.
      node.scrollIntoView({ block: "start", behavior: "instant" });
      const r = node.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
      const hit = document.elementFromPoint(x, y);
      return Boolean(hit && node.contains(hit));
    });
    if (free) return { card, id: (await card.getAttribute("data-tools-category"))! };
  }
  return null;
}

test("a tap on a Tools tile while Uttu is open closes it and still opens the category", async ({ page }) => {
  await simulateComfy(page);
  // The old step chain left the studio; a Tools tile is the press outside that must still work.
  await page.goto("/studio/legacy#outils/tous");
  await expect(page.locator("button[data-tools-category]").first()).toBeVisible();
  await openAssistant(page);
  await expect(panel(page)).toBeVisible();
  const hit = await cardOutsidePanel(page);
  expect(hit, "a Tools tile outside the panel").toBeTruthy();
  await hit!.card.click();
  await expect(page).toHaveURL(new RegExp(`#outils/${hit!.id}$`));
  const size = page.viewportSize();
  const sheet = (size?.width ?? 1280) < 768 || ((size?.height ?? 800) <= 500 && (size?.width ?? 0) > (size?.height ?? 0));
  if (sheet) await expect(panel(page)).toHaveCount(0);
  else await expect(panel(page)).toBeVisible();
});

test("docked on a wide screen, Uttu stays open on a press outside and still closes on Escape", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "one wide run");
  await page.setViewportSize({ width: 1700, height: 900 });
  await simulateComfy(page);
  await page.goto("/studio/legacy#outils/tous");
  await expect(page.locator("button[data-tools-category]").first()).toBeVisible();
  await openAssistant(page);
  await expect(panel(page)).toBeVisible();
  const hit = await cardOutsidePanel(page);
  expect(hit).toBeTruthy();
  await hit!.card.click();
  await expect(page).toHaveURL(new RegExp(`#outils/${hit!.id}$`));
  await expect(panel(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
});
