import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

// 22.11 audit P0-1: Comfy Cloud queues a workflow only for an account with an active Cloud subscription,
// partner nodes included. Every paid model says, in plain words, whether credits alone run it.
mkdirSync("test-results/shots", { recursive: true });

const COPY = {
  en: { credits: "Credits only", cloud: "Cloud subscription + credits", note: "Needs an active Comfy Cloud subscription, then bills credits." },
  fr: { credits: "Crédits seuls", cloud: "Abonnement Cloud + crédits", note: "Demande un abonnement Comfy Cloud actif, puis facture des crédits." },
} as const;

for (const lang of ["en", "fr"] as const) {
  test(`${lang}: the sheet and the tool mark each model as credits only or Cloud subscription + credits`, async ({ page, baseURL }, info) => {
    test.skip(process.env.NEXT_PUBLIC_OPEN_WEIGHTS_MODE !== "off", "Workflows are only listed in the credits build.");
    const copy = COPY[lang];
    const shot = (step: string) => `test-results/shots/runs-on-${lang}-${info.project.name}-${step}.png`;
    await page.context().addCookies([{ name: "u-ttu-locale", value: lang, url: baseURL! }]);
    await page.addInitScript(value => window.localStorage.setItem("u-ttu-locale", value), lang);

    await page.goto("/studio#outils/fix-image");
    await page.locator("[data-task=retouch]").click();
    const sheet = page.locator("[data-task-sheet=retouch]");
    await expect(sheet.locator('[data-task-option="ret-modifier"] [data-runs=credits]')).toHaveText(copy.credits);
    await expect(sheet.locator('[data-task-option="edit-with-reference"] [data-runs=cloud]')).toHaveText(copy.cloud);
    await sheet.locator('[data-task-option="edit-with-reference"]').click();
    await expect(sheet.locator(".u-tp-note")).toContainText(copy.note);
    await sheet.screenshot({ path: shot("sheet") });
    await sheet.locator('[data-task-option="ret-modifier"]').click();
    await sheet.locator("[data-task-go]").click();

    const panel = page.locator("[data-tool-panel=ret-modifier]");
    await expect(panel.locator('[data-model="ret-modifier"] [data-runs=credits]')).toHaveText(copy.credits);
    const kling = panel.locator('[data-model="kling4-image-edit"]');
    await expect(kling.locator("[data-runs=cloud]")).toHaveText(copy.cloud);
    for (const row of await panel.locator("[data-model]").all()) {
      await expect(row.locator("[data-runs]")).toHaveCount(1);
      expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    expect(await panel.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
    await panel.locator("[data-tool-step=modele]").screenshot({ path: shot("tool") });

    await kling.click();
    const imported = page.locator("[data-tool-panel=kling4-image-edit]");
    await expect(imported.locator("[data-import-price]")).toBeVisible();
    await expect(imported.locator("p.u-small [data-runs=cloud]")).toHaveText(copy.cloud);
    await page.screenshot({ path: shot("imported") });

    // A tool with a single Router model says it under the model name.
    await page.goto("/studio#outils/ret-detourer");
    await expect(page.locator("[data-tool-panel=ret-detourer] [data-tool-step=modele] > [data-runs=credits]")).toHaveText(copy.credits);
  });
}
