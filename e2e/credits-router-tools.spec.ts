import { expect, test } from "@playwright/test";
import { modelPrice, modelPriceLabel } from "../src/lib/outils/model-label";
import { outilParId } from "../src/lib/outils/catalogue";

const CARDS = ["ret-relight", "ret-effacer-texte", "dec-fond", "ret-remplir", "dec-structure", "vid-continuer", "vid-avatar"] as const;
const NAMES = {
  "ret-relight": "Bria",
  "ret-effacer-texte": "Bria",
  "dec-fond": "Bria",
  "ret-remplir": "Bria",
  "dec-structure": "Stability",
  "vid-continuer": "Luma Ray 3.2",
  "vid-avatar": "Kling",
} as const;

function openedLabel(id: keyof typeof NAMES): string {
  const outil = outilParId(id);
  if (!outil) throw new Error(id);
  return modelPriceLabel(NAMES[id], modelPrice(outil, { prompt: "", images: 0 }), "fr");
}

test("the seven credits tools show a model and a price, and stay off the open-weights grid", async ({ page }) => {
  await page.goto("/studio/legacy#outils/tous");
  const hub = page.locator("[data-studio-entry]");
  await expect(hub).toBeVisible();
  const credits = process.env.NEXT_PUBLIC_GPU_QUEUE !== "on";
  if (!credits) {
    for (const id of CARDS) await expect(hub.locator(`[data-outil="${id}"]`)).toHaveCount(0);
    await expect(hub.locator("[data-outil=ret-eclairer-ouvert]")).toBeVisible();
    return;
  }
  for (const id of CARDS) {
    const card = hub.locator(`[data-outil="${id}"]`);
    await card.scrollIntoViewIfNeeded();
    await expect(card).toBeVisible();
    const box = await card.boundingBox();
    expect(box && box.height >= 44 && box.width >= 44).toBe(true);
  }
  await hub.locator("[data-outil=ret-detourer]").scrollIntoViewIfNeeded();
  await expect(hub.locator("[data-outil=ret-detourer]")).toBeVisible();
  await hub.locator("[data-outil=ret-relight]").click();
  const panel = page.locator("[data-tool-model=ret-relight]");
  await expect(panel.locator("[data-model-current]")).toHaveText(openedLabel("ret-relight"));
  await expect(panel.locator("[data-model-current]")).toContainText(/crédits estimés/);
  await expect(panel.locator("[data-light-type='sunrise light']")).toHaveAttribute("aria-pressed", "true");
  const chip = panel.locator("[data-light-direction=side]");
  const chipBox = await chip.boundingBox();
  expect(chipBox && chipBox.height >= 44).toBe(true);
  expect(await panel.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  await page.goto("/studio/legacy#outils/ret-remplir");
  await expect(page.locator("[data-tool-model=ret-remplir] [data-model-current]")).toHaveText(openedLabel("ret-remplir"));
  await page.goto("/studio/legacy#outils/vid-avatar");
  await expect(page.locator("[data-avatar-hint]")).toBeVisible();
  await expect(page.locator("[data-tool-model=vid-avatar] [data-model-current]")).toHaveText(openedLabel("vid-avatar"));
  await expect(page.locator("[data-tool-model=vid-avatar]")).not.toContainText(/\bAAA\b/);
});
