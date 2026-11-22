import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { outilsAbonnement } from "../src/lib/outils/access";

// 22.11 audit P0-3: the 26 subscription options said « Comfy subscription » on the sheet, then the tool
// button read « ≈ 2 credits estimated » (Image from references), ≈ 20 (360° panorama), ≈ 1 (split voice
// and music) with no mention of it. Comfy Cloud bills GPU time in credits, so the estimate stays, and
// it always travels with the same Cloud label as the model mark: on the model line, on the button and
// in the confirmation.
mkdirSync("test-results/shots", { recursive: true });

const SUB = { en: "Cloud subscription + credits", fr: "Abonnement Cloud + crédits" } as const;

test("every subscription tool of the credits home names the subscription next to its estimate", async ({ page }) => {
  test.skip(process.env.NEXT_PUBLIC_OPEN_WEIGHTS_MODE !== "off", "The credits home is the one that lists subscription tools.");
  const ids = outilsAbonnement({ creditsOnly: true, nanoBanana: false }).map(outil => outil.id);
  expect(ids.length).toBe(25);
  for (const id of ids) {
    await page.goto(`/studio#outils/${id}`);
    const panel = page.locator(`[data-tool-model="${id}"]`);
    await expect(panel.locator("[data-tool-subscription]"), id).toHaveText(SUB.fr);
    const cost = panel.locator("[data-tool-go] .u-tool-go-cost");
    if (await cost.count()) await expect(cost, id).toContainText(`· ${SUB.fr}`);
  }
});

for (const lang of ["en", "fr"] as const) {
  test(`${lang}: Image from references says the subscription with its ≈ 2 credits`, async ({ page, baseURL }, info) => {
    test.skip(process.env.NEXT_PUBLIC_OPEN_WEIGHTS_MODE !== "off", "The credits home is the one that lists subscription tools.");
    await page.context().addCookies([{ name: "u-ttu-locale", value: lang, url: baseURL! }]);
    await page.addInitScript(value => window.localStorage.setItem("u-ttu-locale", value), lang);
    await page.goto("/studio#outils/img-refs");
    const panel = page.locator("[data-tool-model=img-refs]");
    await expect(panel.locator("[data-tool-subscription]")).toHaveText(SUB[lang]);
    const estimate = lang === "en" ? "≈ 2 credits estimated" : "≈ 2 crédits estimés";
    await expect(panel.locator("[data-tool-go] .u-tool-go-cost")).toHaveText(`${estimate} · ${SUB[lang]}`);
    await page.screenshot({ path: `test-results/shots/subscription-price-${lang}-${info.project.name}.png` });
  });
}
