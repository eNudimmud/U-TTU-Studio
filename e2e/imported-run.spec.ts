import { expect, test, type Page } from "@playwright/test";
import { deflateSync } from "node:zlib";
import { readFileSync, writeFileSync } from "node:fs";
import { simulateComfy } from "./helpers/simulate-comfy";
import { RELAY_LIMIT, heavyJpeg, simulateRelay } from "./helpers/heavy-files";

// 18.11: « Contact sheet from references » (three phone photos) did nothing after the credit
// confirm: Comfy refused the graph, the error was swallowed, no wait line, no message.
// An imported sheet now shows a wait line while it runs and a visible line when it stops.
test.use({ hasTouch: true });
test.setTimeout(150_000);

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc(buf: Buffer) {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "latin1");
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, tail]);
}
/** A real PNG of noise, as heavy as a phone screenshot (~12 MB, it does not compress). */
function heavyPng(path: string, side = 2000) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(side, 0); header.writeUInt32BE(side, 4);
  header[8] = 8; header[9] = 2;
  const raw = Buffer.alloc((side * 3 + 1) * side);
  let seed = 7;
  for (let i = 0; i < raw.length; i++) { seed = (seed * 1103515245 + 12345) >>> 0; raw[i] = i % (side * 3 + 1) === 0 ? 0 : seed >>> 24; }
  writeFileSync(path, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header), chunk("IDAT", deflateSync(raw, { level: 1 })), chunk("IEND", Buffer.alloc(0))]));
  return path;
}
/** A second phone-weight JPEG with another picture, so the upload memo cannot fold it into the first. */
function otherJpeg(path: string, bytes = 6_000_000) {
  const jpeg = readFileSync("public/exemples/outils/prise-uttu-quai-poster.jpg");
  writeFileSync(path, Buffer.concat([jpeg, Buffer.alloc(bytes - jpeg.length, 0x20)]));
  return path;
}

async function fillContactSheet(page: Page, outputPath: (name: string) => string) {
  await page.goto("/studio#outils/contact-references");
  const panel = page.locator('[data-tool-panel="contact-step-1"]');
  await expect(panel).toBeVisible();
  await panel.locator('[data-import-input="person"]').setInputFiles(heavyPng(outputPath("person.png")));
  await panel.locator('[data-import-input="place"]').setInputFiles(heavyJpeg(outputPath("place.jpg")));
  await panel.locator('[data-import-input="prop"]').setInputFiles(otherJpeg(outputPath("object.jpg")));
  await panel.locator("textarea").fill("Personnage presente la canette dans sa main");
  return panel;
}

test("a refused contact sheet says so on screen, and Run comes back", async ({ page }, info) => {
  test.skip(process.env.NEXT_PUBLIC_OPEN_WEIGHTS_MODE !== "off", "Partner workflows are closed in the open-weights build.");
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await simulateComfy(page);
  await page.route(/\/api\/prompt$/, route => route.fulfill({ status: 400, json: { error: { type: "prompt_outputs_failed_validation", message: "Prompt outputs failed validation" }, node_errors: { "98": { errors: [{ message: "Required input is missing", details: "images" }], class_type: "BatchImagesNode" } } } }));
  const panel = await fillContactSheet(page, name => info.outputPath(name));
  await panel.locator("[data-import-run]").tap();
  await panel.locator("[data-tool-confirm]").tap();
  const why = panel.locator("[data-import-why]");
  await expect(why).toContainText("Comfy a refusé ce lancement. Rien n'a été dépensé.");
  await expect(why).toBeInViewport();
  await expect(panel.locator("[data-import-run]")).toBeEnabled();
  await expect(panel.locator('[data-comfy-progress="import"]')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("refused.png") });
  expect(errors).toEqual([]);
});

test("a lost answer from Comfy says the run stopped, never that nothing happened", async ({ page }, info) => {
  test.skip(process.env.NEXT_PUBLIC_OPEN_WEIGHTS_MODE !== "off", "Partner workflows are closed in the open-weights build.");
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await simulateComfy(page);
  await page.route(/\/api\/prompt$/, route => route.abort("connectionreset"));
  const panel = await fillContactSheet(page, name => info.outputPath(name));
  await panel.locator("[data-import-run]").tap();
  await panel.locator("[data-tool-confirm]").tap();
  await expect(panel.locator("[data-import-why]")).toContainText("Le lancement s'est arrêté sur cette page.");
  await expect(panel.locator("[data-import-run]")).toBeEnabled();
  expect(errors).toEqual([]);
});

test("three phone photos go up under the relay limit, with a wait line until the sheet is saved", async ({ page }, info) => {
  test.skip(process.env.NEXT_PUBLIC_OPEN_WEIGHTS_MODE !== "off", "Partner workflows are closed in the open-weights build.");
  await simulateComfy(page);
  const relay = await simulateRelay(page);
  const sent: Record<string, { class_type: string; inputs: Record<string, unknown> }>[] = [];
  let release = () => {};
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/api\/prompt$/, async route => { sent.push(route.request().postDataJSON()?.prompt ?? {}); await held; return route.fallback(); });
  const panel = await fillContactSheet(page, name => info.outputPath(name));
  await panel.locator("[data-import-run]").tap();
  await panel.locator("[data-tool-confirm]").tap();
  const wait = panel.locator('[data-comfy-progress="import"]');
  await expect(wait).toBeVisible();
  await expect(wait).toBeInViewport();
  await expect(panel.locator("[data-import-run]")).toBeDisabled();
  await expect.poll(() => sent.length, { timeout: 60_000 }).toBe(1);
  await page.screenshot({ path: info.outputPath("running.png") });
  release();
  await expect(panel.locator("[data-import-why]")).toContainText("Enregistré dans ce projet.", { timeout: 60_000 });
  await expect(wait).toHaveCount(0);
  const uploads = await relay.sent();
  expect(uploads).toHaveLength(3);
  for (const upload of uploads) expect(upload.bytes).toBeLessThan(RELAY_LIMIT);
  expect(await relay.refused()).toBe(0);
  const loads = ["1", "2", "5"].map(node => sent[0][node].inputs.image);
  expect(new Set(loads).size).toBe(3);
  await page.screenshot({ path: info.outputPath("done.png") });
});

// 22.11 P0: Comfy Cloud queues every imported graph and refuses that queue to an account without an
// active Cloud plan (402 PAYMENT_REQUIRED, subscription_inactive), partner nodes included. Kling 4.0
// Image showed ≈ 20 credits, took the confirm, then failed at 3 % with « abonnement GPU ».
test("a credits-only account hears the Cloud queue is closed before any confirm, and nothing is sent", async ({ page }, info) => {
  test.skip(process.env.NEXT_PUBLIC_OPEN_WEIGHTS_MODE !== "off", "Partner workflows are closed in the open-weights build.");
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await simulateComfy(page);
  let checks = 0, prompts = 0, uploads = 0;
  await page.route("**/api/router/customers/cloud-subscription-status", route => {
    checks += 1;
    return route.fulfill({ json: { has_fund: true, is_active: false, is_edu: false } });
  });
  page.on("request", request => {
    if (/\/api\/prompt$/.test(request.url())) prompts += 1;
    if (/\/api\/upload\/|\/blob|\/uploads?\//.test(request.url()) && request.method() !== "GET") uploads += 1;
  });
  await page.goto("/studio#outils/ret-modifier");
  const model = page.locator('[data-model="kling4-image-edit"]');
  await expect(model).toBeVisible();
  await model.tap();
  const panel = page.locator('[data-tool-panel="kling4-image-edit"]');
  await expect(panel).toBeVisible();
  await panel.locator('[data-import-input="picture"]').setInputFiles("public/exemples/outils/prise-uttu-quai-poster.jpg");
  await panel.locator("textarea").fill("Même personne, coiffure années 50");
  await panel.locator("[data-import-run]").tap();
  const why = panel.locator("[data-import-why]");
  await expect(why).toContainText("Ce modèle demande un abonnement Comfy Cloud actif en plus des crédits. Ce compte n'en a pas, donc rien n'a été dépensé.");
  await expect(why).not.toContainText("GPU");
  await expect(page.locator("[data-tool-confirm]")).toHaveCount(0);
  await expect(panel.locator("[data-import-run]")).toBeEnabled();
  expect(checks).toBe(1);
  expect(prompts).toBe(0);
  expect(uploads).toBe(0);
  await page.screenshot({ path: info.outputPath("cloud-queue-closed.png") });
  expect(errors).toEqual([]);
});

// A visitor with no linked Comfy account is not told « this account has no subscription »: the
// account check is skipped, and the run asks for a Comfy key, as before.
test("a visitor with no linked account is not told about a subscription, only to link a key", async ({ page }) => {
  test.skip(process.env.NEXT_PUBLIC_OPEN_WEIGHTS_MODE !== "off", "Partner workflows are closed in the open-weights build.");
  let checks = 0, prompts = 0;
  await page.route("**/api/router/customers/cloud-subscription-status", route => {
    checks += 1;
    return route.fulfill({ json: { is_active: false } });
  });
  page.on("request", request => { if (/\/api\/prompt$/.test(request.url())) prompts += 1; });
  await page.goto("/studio#outils/ret-modifier");
  const model = page.locator('[data-model="kling4-image-edit"]');
  await expect(model).toBeVisible();
  await model.tap();
  const panel = page.locator('[data-tool-panel="kling4-image-edit"]');
  await panel.locator('[data-import-input="picture"]').setInputFiles("public/exemples/outils/prise-uttu-quai-poster.jpg");
  await panel.locator("textarea").fill("Même personne, coiffure années 50");
  await panel.locator("[data-import-run]").tap();
  const confirm = page.locator("[data-tool-confirm]");
  if (await confirm.count()) await confirm.tap();
  const why = panel.locator("[data-import-why]");
  await expect(why).toContainText("Relie d'abord une clé Comfy");
  await expect(why).not.toContainText("Ce compte n'en a pas");
  expect(checks).toBe(0);
  expect(prompts).toBe(0);
});
