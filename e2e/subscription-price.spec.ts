import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { outilsAbonnement } from "../src/lib/outils/access";

// 22.11 audit P0-3: the 26 subscription options said « Comfy subscription » on the sheet, then the tool
// button read « ≈ 2 credits estimated » (Image from references), ≈ 20 (360° panorama), ≈ 1 (split voice
// and music). A subscription tool names the subscription and never a credits price.
mkdirSync("test-results/shots", { recursive: true });

const SUB = { en: "Comfy subscription", fr: "Abonnement Comfy" } as const;

test("every subscription tool of the credits home names the subscription and shows no credits price", async ({ page }) => {
  test.skip(process.env.NEXT_PUBLIC_OPEN_WEIGHTS_MODE !== "off", "The credits home is the one that lists subscription tools.");
  const ids = outilsAbonnement({ creditsOnly: true, nanoBanana: false }).map(outil => outil.id);
  expect(ids.length).toBe(25);
  for (const id of ids) {
    await page.goto(`/studio#outils/${id}`);
    const panel = page.locator(`[data-tool-model="${id}"]`);
    await expect(panel.locator("[data-tool-subscription]"), id).toHaveText(SUB.fr);
    await expect(panel.locator("[data-model-current]"), id).not.toContainText(/crédit/);
    await expect(panel.locator("[data-tool-go]"), id).toContainText(SUB.fr);
    await expect(panel.locator("[data-tool-go]"), id).not.toContainText(/crédit/);
  }
});

for (const lang of ["en", "fr"] as const) {
  test(`${lang}: Image from references shows the subscription, not ≈ 2 credits`, async ({ page, baseURL }, info) => {
    test.skip(process.env.NEXT_PUBLIC_OPEN_WEIGHTS_MODE !== "off", "The credits home is the one that lists subscription tools.");
    await page.context().addCookies([{ name: "u-ttu-locale", value: lang, url: baseURL! }]);
    await page.addInitScript(value => window.localStorage.setItem("u-ttu-locale", value), lang);
    await page.goto("/studio#outils/img-refs");
    const panel = page.locator("[data-tool-model=img-refs]");
    await expect(panel.locator("[data-tool-go-subscription]")).toHaveText(SUB[lang]);
    await expect(panel).not.toContainText(/credits? estimated|crédits? estimés?/);
    await page.screenshot({ path: `test-results/shots/subscription-price-${lang}-${info.project.name}.png` });
  });
}
