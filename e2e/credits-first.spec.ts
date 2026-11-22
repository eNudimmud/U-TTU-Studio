import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

// 22.11 audit P0-2: « Voice from text » and « Dialogue » opened on a Fish Audio Comfy Cloud workflow,
// which needs a Cloud subscription, although a Router model runs the same job on credits alone.
// A card and a tool now open on the credits-only model; Cloud workflows follow, marked.
mkdirSync("test-results/shots", { recursive: true });

const CREDITS = { en: "Credits only", fr: "Crédits seuls" } as const;

for (const lang of ["en", "fr"] as const) {
  test(`${lang}: Voice from text opens on its credits-only model, Cloud workflows after it`, async ({ page, baseURL }, info) => {
    test.skip(process.env.NEXT_PUBLIC_OPEN_WEIGHTS_MODE !== "off", "Workflows are only listed in the credits build.");
    const shot = (step: string) => `test-results/shots/credits-first-${lang}-${info.project.name}-${step}.png`;
    await page.context().addCookies([{ name: "u-ttu-locale", value: lang, url: baseURL! }]);
    await page.addInitScript(value => window.localStorage.setItem("u-ttu-locale", value), lang);

    await page.goto("/studio#outils/sound");
    await page.locator("[data-task=voice]").click();
    const sheet = page.locator("[data-task-sheet=voice]");
    const first = sheet.locator("[data-task-option]").first();
    await expect(first).toHaveAttribute("aria-checked", "true");
    await expect(first.locator("[data-runs=credits]")).toHaveText(CREDITS[lang]);
    await expect(sheet.locator("[data-runs=cloud]")).toHaveCount(0);
    await sheet.screenshot({ path: shot("sheet") });
    await sheet.locator("[data-task-go]").click();
    await expect(page).toHaveURL(/#outils\/son-voix$/);

    const panel = page.locator("[data-tool-model=son-voix]");
    const rows = panel.locator("[data-model]");
    await expect(rows.first()).toHaveAttribute("aria-checked", "true");
    const marks = await rows.evaluateAll(nodes => nodes.map(node => node.querySelector("[data-runs]")?.getAttribute("data-runs")));
    expect(marks[0]).toBe("credits");
    expect(marks.lastIndexOf("credits")).toBeLessThan(marks.indexOf("cloud") < 0 ? Infinity : marks.indexOf("cloud"));
    await panel.locator("[data-tool-step=modele]").screenshot({ path: shot("tool") });

    await page.goto("/studio#outils/sound");
    await page.locator("[data-task=dialogue]").click();
    const dialogue = page.locator("[data-task-sheet=dialogue] [data-task-option]").first();
    await expect(dialogue.locator("[data-runs=credits]")).toHaveText(CREDITS[lang]);
  });
}
