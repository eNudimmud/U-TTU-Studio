import { expect, test } from "@playwright/test";

const CARDS = ["ret-relight", "ret-effacer-texte", "dec-fond", "ret-remplir", "dec-structure", "vid-continuer", "vid-avatar"];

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
  await expect(panel.locator("[data-model-current]")).toHaveText("Bria");
  await expect(panel.locator("[data-model-price]")).toContainText(/12[,.]07/);
  await expect(panel.locator("[data-light-type='sunrise light']")).toHaveAttribute("aria-pressed", "true");
  const chip = panel.locator("[data-light-direction=side]");
  const chipBox = await chip.boundingBox();
  expect(chipBox && chipBox.height >= 44).toBe(true);
  await page.goto("/studio/legacy#outils/ret-remplir");
  await expect(page.locator("[data-tool-model=ret-remplir] [data-model-price]")).toContainText(/9[,.]05/);
  await page.goto("/studio/legacy#outils/vid-avatar");
  await expect(page.locator("[data-avatar-hint]")).toBeVisible();
  await expect(page.locator("[data-tool-model=vid-avatar] [data-model-current]")).toHaveText("Kling");
});
