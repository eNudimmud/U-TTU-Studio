import { expect, test } from "@playwright/test";
import { NOMBRE_OUTILS_TOUS } from "../src/lib/outils/nombre";
import { sectionTools } from "../src/lib/sections/tools";
import type { Step } from "../src/lib/sections/registry";

// PR B « Redirections » : les écrans CAST, DÉCOR, PRISE et Finaliser sont injoignables (leurs adresses ouvrent Tools). Ils sont supprimés en PR E, avec ce fichier.
test.skip(true, 'PR B : écrans CAST, DÉCOR, PRISE et Finaliser retirés du parcours, supprimés en PR E.');

const ROUTES: { stepParam: string; step: Step }[] = [
  { stepParam: "personnage", step: "cast" },
  { stepParam: "scene", step: "set" },
  { stepParam: "prise", step: "shoot" },
  { stepParam: "montage", step: "edit" },
  { stepParam: "finaliser", step: "finish" },
];

test("chaque pas garde ses outils fermés, sans partenaire, avec un devis du registre", async ({ page }) => {
  await page.goto("/studio/legacy#outils/tous");
  const lead = page.locator("[data-outils-tools] p").first();
  const counts = page.locator("[data-credits-space] .u-family-n");
  await expect(counts.first()).toHaveText(/\d/);
  const shelves = await counts.evaluateAll(nodes => nodes.reduce((sum, node) => sum + Number(node.textContent), 0));
  await expect(lead).toContainText(new RegExp(`${shelves} (outils|tools)`));
  await expect(lead).not.toContainText(String(NOMBRE_OUTILS_TOUS));
  await expect(page.locator("[data-outil=vid-kling], [data-step-tool=vid-kling]")).toHaveCount(0);

  for (const { stepParam, step } of ROUTES) {
    await page.goto(`/studio/legacy?step=${stepParam}`);
    const strip = page.locator(`[data-step-tools=${step}]`);
    const expected = sectionTools(step).map(row => row.tool.id);
    if (expected.length === 0) {
      await expect(strip).toHaveCount(0);
      continue;
    }
    const head = strip.locator("> button");
    await expect(head).toHaveAttribute("aria-expanded", "false");
    await expect(head).toContainText(/Plus d.outils|More tools/);
    expect((await head.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await head.click();
    const ids = await strip.locator("[data-step-tool]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-step-tool")));
    expect(ids).toEqual(expected);
    for (const card of await strip.locator("[data-step-tool]").all()) {
      const box = (await card.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
      await expect(card.locator("[data-step-tool-quote]")).toContainText(/crédits? estimés?|credits estimated/);
    }
    const silent = await page.locator("button:disabled:not([aria-describedby])").count();
    expect(silent).toBe(0);
  }
});
