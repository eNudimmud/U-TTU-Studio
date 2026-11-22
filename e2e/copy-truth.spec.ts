import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { linkComfyKey, mockSubscription } from "./helpers/universe-subscription";

// 22.11 audit P0-1: the Guide, the FAQ and the closed Cinema screen said every tool works with credits
// only. Comfy Cloud workflows also need a Cloud subscription; the copy now says which models do.
mkdirSync("test-results/shots", { recursive: true });

const COPY = {
  en: {
    q: "Do I need a Comfy subscription?",
    a: "Not for models marked “Credits only”: they run on your Comfy credits.",
    cinema: "In Tools, models marked “Credits only” work with credits alone. The others need a Comfy Cloud subscription.",
  },
  fr: {
    q: "Faut-il un abonnement Comfy ?",
    a: "Pas pour les modèles « Crédits seuls » : ils tournent avec tes crédits Comfy.",
    cinema: "Dans Outils, les modèles « Crédits seuls » fonctionnent avec des crédits seulement. Les autres demandent un abonnement Comfy Cloud.",
  },
} as const;

for (const lang of ["en", "fr"] as const) {
  test(`${lang}: the Guide FAQ and the closed Cinema screen say which models need a Cloud subscription`, async ({ page, baseURL }, info) => {
    const copy = COPY[lang];
    const shot = (step: string) => `test-results/shots/copy-truth-${lang}-${info.project.name}-${step}.png`;
    await page.context().addCookies([{ name: "u-ttu-locale", value: lang, url: baseURL! }]);
    await page.addInitScript(value => window.localStorage.setItem("u-ttu-locale", value), lang);

    await page.goto("/guide#faq");
    const item = page.locator("#faq details", { hasText: copy.q });
    await item.locator("summary").click();
    await expect(item).toContainText(copy.a);
    await expect(page.locator("body")).not.toContainText(/work with credits only\.|fonctionnent avec des crédits seulement\. Sur chaque/);
    await item.scrollIntoViewIfNeeded();
    await page.screenshot({ path: shot("faq") });

    await linkComfyKey(page);
    await mockSubscription(page, false);
    await page.goto("/studio");
    await page.locator("[data-section=cinema]").click();
    const closed = page.locator("[data-universe-closed]");
    await expect(closed).toContainText(copy.cinema);
    await page.screenshot({ path: shot("cinema") });
  });
}
