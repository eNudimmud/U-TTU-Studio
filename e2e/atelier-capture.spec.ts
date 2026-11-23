import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";

// Atelier d'import, B8: screenshots of one card for its import PR, desktop and mobile.
// Runs only when asked: ATELIER_CARD=<card id in /studio#outils/…> [ATELIER_SHOTS=dir].
// No Comfy call: the card is opened, not run.
const card = process.env.ATELIER_CARD ?? "";
const dir = process.env.ATELIER_SHOTS ?? "test-results/atelier";

test.skip(!card, "set ATELIER_CARD to capture a card");

test("capture the card for the import PR", async ({ page }, info) => {
  await page.goto(`/studio#outils/${card}`);
  const panel = page.locator("[data-tool-panel]").first();
  await expect(panel).toBeVisible({ timeout: 30_000 });
  await page.waitForLoadState("networkidle");
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: `${dir}/${card}-${info.project.name}.png`, fullPage: false });
});
