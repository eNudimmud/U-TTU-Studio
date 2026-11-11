import { expect, test } from "@playwright/test";
import { simulateComfy } from "./helpers/simulate-comfy";
import { OPEN_WEIGHTS_MODE } from "../src/lib/open-weights";
import { NOMBRE_OUTILS } from "../src/lib/outils/nombre";

// Contest build (open weights only, the default): no partner engine anywhere, one tool count.
test.skip(!OPEN_WEIGHTS_MODE, "open-weights mode is off for this build");

test("open weights : aucun outil partenaire, un seul compte, pas d’interrupteur partenaires", async ({ page }) => {
  await simulateComfy(page);
  // Even a device that once turned partner services on stays on open weights.
  await page.addInitScript(() => localStorage.setItem("u-ttu-moteurs", JSON.stringify({ partenaires: true, nanoBanana: true, openWeightsOnly: false, engine: "ltx", engineManual: false })));
  await page.goto("/studio/legacy#outils/tous");
  const rail = page.locator("[data-rail] .u-rail-head");
  if (await rail.isVisible()) await expect(rail).toContainText(String(NOMBRE_OUTILS));
  await expect(page.locator('[data-outil="img-klein"]')).toBeVisible();
  for (const id of ["vid-vidu", "vid-genjutsu", "3d-tripo", "3d-hunyuan", "3d-meshy", "img-360", "vid-ltx-image"]) {
    await expect(page.locator(`[data-outil="${id}"]`)).toHaveCount(0);
  }
  await page.locator("[data-outils-search]").fill("");
  await page.locator("button.u-credit").first().click();
  await expect(page.locator("[data-compte-partenaires]")).toHaveCount(0);
});

test("credits catalogue : Image rapide stays, GPU-only 3D does not open a dead panel", async ({ page }) => {
  await simulateComfy(page);
  await page.goto("/studio/legacy#outils/img-klein");
  const panel = page.locator("[data-tool-panel=\"img-klein\"]");
  await expect(panel).toBeVisible({ timeout: 20_000 });
  await expect(panel.locator("[data-model-current]")).toContainText("Luma Photon Flash");
  await page.goto("/studio/legacy#outils/3d-ouvert");
  await expect(page.locator("[data-tool-panel=\"3d-ouvert\"]")).toHaveCount(0);
});
