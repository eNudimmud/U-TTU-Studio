import { expect, test } from "@playwright/test";
import { simulateComfy } from "./helpers/simulate-comfy";

const STILL = "e2e/fixtures/reperage-terrain.png";

// « Photo produit » gets a credits-only option: Seedream 5.5 edit on Router, the starting photo then
// the product, no Comfy Cloud subscription. The body is checked; nothing leaves the machine.
test("photo produit : crédits seuls, la photo puis le produit, un seul appel Router Seedream 5.5", async ({ page }) => {
  test.skip(process.env.NEXT_PUBLIC_GPU_QUEUE === "on", "credits build required");
  await simulateComfy(page);
  const bodies: { url: string; body: Record<string, unknown> }[] = [];
  let prompts = 0;
  page.on("request", request => { if (/\/api\/prompt$/.test(request.url())) prompts += 1; });
  await page.route(/\/api\/router\//, async route => {
    const url = route.request().url();
    if (url.includes("/customers/")) return route.fallback();
    if (route.request().method() === "POST" && /\/requests$/.test(url)) {
      bodies.push({ url, body: route.request().postDataJSON() });
      return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ request_id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee", estimate: { credits: 10.85 } }) });
    }
    if (url.endsWith("/status")) return route.fulfill({ json: { status: "COMPLETED" } });
    return route.fulfill({ contentType: "image/png", body: Buffer.from("png") });
  });
  await page.goto("/studio/legacy#outils/prod-seedream");
  const panel = page.locator('[data-tool-model="prod-seedream"]');
  await expect(panel).toBeVisible();
  await expect(panel.locator("[data-model-current]")).toContainText("Seedream 5.5");
  await expect(panel.locator("[data-model-current]")).toContainText("10,85");
  await expect(panel.locator("[data-product-hint]")).toContainText("puis une photo du produit");
  await panel.locator("[data-outil-file=image] input[type=file]").setInputFiles(STILL);
  await panel.locator("[data-outil-file=image2] input[type=file]").setInputFiles(STILL);
  await panel.locator("textarea").first().fill("Sur la table, à gauche");
  await panel.locator("[data-tool-go]").click();
  await expect(panel.locator("[data-tool-ask]")).toBeVisible();
  await panel.locator("[data-tool-confirm]").click();
  await expect(panel.locator("[data-tool-done]")).toBeVisible({ timeout: 30_000 });
  expect(bodies).toHaveLength(1);
  expect(bodies[0].url).toContain("byteplus/seedream-5-5-261028");
  const body = bodies[0].body;
  expect(Array.isArray(body.image) && (body.image as string[]).length).toBe(2);
  for (const image of body.image as string[]) expect(image).toMatch(/^data:image\/(png|jpeg|webp);base64,/);
  expect(String(body.prompt)).toMatch(/^Place the product from the second image into the first image/);
  expect(String(body.prompt)).toContain("Sur la table, à gauche");
  expect(body).toMatchObject({ size: "1.5K", response_format: "b64_json", output_format: "png", watermark: false });
  // Router only: no Comfy Cloud queue, so no subscription is needed.
  expect(prompts).toBe(0);
});

for (const tool of [
  { id: "color-seedream", text: "Pastel", expect: /^Colour this drawing/ },
  { id: "sheet-seedream", text: "", expect: /^A character sheet/ },
  { id: "thumb-seedream", text: "Le quai", expect: /The title "Le quai"/ },
]) {
  test(`${tool.id} : crédits seuls, une image, Seedream 5.5`, async ({ page }) => {
    test.skip(process.env.NEXT_PUBLIC_GPU_QUEUE === "on", "credits build required");
    await simulateComfy(page);
    const bodies: Record<string, unknown>[] = [];
    await page.route(/\/api\/router\//, async route => {
      const url = route.request().url();
      if (url.includes("/customers/")) return route.fallback();
      if (route.request().method() === "POST" && /\/requests$/.test(url)) {
        expect(url).toContain("byteplus/seedream-5-5-261028");
        bodies.push(route.request().postDataJSON());
        return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ request_id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee", estimate: { credits: 8.44 } }) });
      }
      if (url.endsWith("/status")) return route.fulfill({ json: { status: "COMPLETED" } });
      return route.fulfill({ contentType: "image/png", body: Buffer.from("png") });
    });
    await page.goto(`/studio/legacy#outils/${tool.id}`);
    const panel = page.locator(`[data-tool-model="${tool.id}"]`);
    await expect(panel.locator("[data-model-current]")).toContainText("Seedream 5.5");
    await expect(panel.locator("[data-model-current]")).toContainText("8,44");
    await panel.locator("[data-outil-file=image] input[type=file]").setInputFiles(STILL);
    if (tool.text) await panel.locator("textarea").first().fill(tool.text);
    await panel.locator("[data-tool-go]").click();
    await panel.locator("[data-tool-confirm]").click();
    await expect(panel.locator("[data-tool-done]")).toBeVisible({ timeout: 30_000 });
    expect(bodies).toHaveLength(1);
    expect(String(bodies[0].image)).toMatch(/^data:image\/(png|jpeg|webp);base64,/);
    expect(String(bodies[0].prompt)).toMatch(tool.expect);
  });
}
