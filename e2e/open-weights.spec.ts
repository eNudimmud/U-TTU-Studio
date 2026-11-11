import { expect, test } from "@playwright/test";
import { simulateComfy } from "./helpers/simulate-comfy";
import { OPEN_WEIGHTS_MODE } from "../src/lib/open-weights";
import { NOMBRE_OUTILS } from "../src/lib/outils/nombre";

// Credits catalogue: Router tools are listed, GPU-only workflows stay hidden. Comfy is mocked.
test.skip(!OPEN_WEIGHTS_MODE, "open-weights mode is off for this build");

test("crédits : les outils Router sont là, les workflows GPU seuls restent cachés", async ({ page }) => {
  await simulateComfy(page);
  await page.goto("/studio/legacy#outils/tous");
  const rail = page.locator("[data-rail] .u-rail-head");
  if (await rail.isVisible()) await expect(rail).toContainText(String(NOMBRE_OUTILS));
  await expect(page.locator('[data-outil="img-klein"]')).toBeVisible();
  for (const id of ["vid-genjutsu", "3d-tripo", "3d-hunyuan", "3d-meshy", "img-360", "vid-ltx-image", "vid-raccord", "vid-mouvement"]) {
    await expect(page.locator(`[data-outil="${id}"]`)).toHaveCount(0);
  }
  await page.goto("/studio/legacy#outils/img-klein");
  await expect(page.locator("[data-tool-panel=img-klein] [data-model-current]")).toHaveText("GPT Image");
  await page.goto("/studio/legacy#outils/3d-ouvert");
  await expect(page.locator('[data-tool-panel="3d-ouvert"]')).toHaveCount(0);
});
