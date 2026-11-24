import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const GUIDE = "e2e/fixtures/guide-5s.mp4";
const VIDEO = readFileSync(GUIDE);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("u-ttu-rendu", JSON.stringify({ mode: "key", key: "comfyui-screenshot1" }));
  });
});

test("music that is too large is refused before the confirm dialog", async ({ page }, info) => {
  const requests: string[] = [];
  page.on("request", request => requests.push(request.url()));
  await page.goto("/studio/legacy#outils/vid-blockout");
  const sheet = page.locator("[data-blockout-sheet]");
  await expect(sheet).toBeVisible();
  await sheet.locator("[data-blockout-guide]").setInputFiles(GUIDE);
  await expect(sheet.locator("[data-blockout-price]")).toHaveAttribute("data-blockout-price", "419");
  await sheet.locator("[data-blockout-music]").setInputFiles({
    name: "long.wav",
    mimeType: "audio/wav",
    buffer: Buffer.alloc(4_500_000),
  });
  const why = sheet.locator("[data-blockout-music-why]");
  await expect(why).toHaveAttribute("data-blockout-music-why", "size");
  await expect(why).toContainText("4.4");
  await sheet.locator("[data-blockout-confirm]").click();
  await expect(sheet.locator("[data-blockout-ask]")).toHaveCount(0);
  await expect(sheet.locator("[data-blockout-confirm]")).not.toHaveAttribute("data-blockout-confirm", "ready");
  expect(requests.some(url => /comfy\.org|fal\.ai|\/api\/router\/upload/.test(url))).toBe(false);
  const width = info.project.name === "mobile" ? 390 : 1280;
  await page.screenshot({ path: `/opt/cursor/artifacts/blockout-music-size-${width}.png` });
});

test("the finished clip and its cost line sit inside the viewport", async ({ page }, info) => {
  const posted: string[] = [];
  await page.route("**/api/router/**", async route => {
    const url = route.request().url();
    const method = route.request().method();
    if (url.includes("/customers/balance")) return route.fulfill({ json: { amount_cents: 50_000_000 } });
    if (url.includes("/upload") && method === "POST") return route.fulfill({ json: { download_url: "https://storage.example/guide.mp4" } });
    if (url.endsWith("/requests") && method === "POST") {
      posted.push(route.request().postData() ?? "");
      return route.fulfill({ json: { request_id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" } });
    }
    if (url.endsWith("/status")) return route.fulfill({ json: { status: "COMPLETED" } });
    if (url.endsWith("/file")) {
      return route.fulfill({
        status: 200,
        contentType: "video/mp4",
        body: VIDEO,
        headers: { "x-comfy-credits-used": "418.85" },
      });
    }
    return route.fulfill({ status: 404, body: "mocked" });
  });
  await page.goto("/studio/legacy#outils/vid-blockout");
  const sheet = page.locator("[data-blockout-sheet]");
  await expect(sheet).toBeVisible();
  await sheet.locator("[data-blockout-guide]").setInputFiles(GUIDE);
  await expect(sheet.locator("[data-blockout-price]")).toHaveAttribute("data-blockout-price", "419");
  await sheet.locator("[data-blockout-confirm]").click();
  await expect(sheet.locator("[data-blockout-ask]")).toBeVisible();
  await sheet.locator("[data-blockout-send]").click();
  const video = sheet.locator("[data-blockout-result] video");
  const cost = sheet.locator("[data-blockout-cost='read']");
  await expect(cost).toBeVisible({ timeout: 30_000 });
  await expect(cost).toContainText("419");
  await video.evaluate(element => {
    const node = element as HTMLVideoElement;
    if (node.readyState >= 1) return;
    return new Promise<void>(resolve => node.addEventListener("loadedmetadata", () => resolve(), { once: true }));
  });
  await expect.poll(async () => {
    const box = await cost.boundingBox();
    const viewport = page.viewportSize();
    const tabs = await page.locator("[data-tabs]").boundingBox();
    if (!box || !viewport) return false;
    const limit = tabs && tabs.y < viewport.height ? tabs.y : viewport.height;
    return box.y >= 0 && box.y + box.height <= limit + 1;
  }, { timeout: 8_000 }).toBe(true);
  const ratio = await video.evaluate(element => getComputedStyle(element).aspectRatio);
  expect(ratio.replace(/\s/g, "")).toBe("16/9");
  expect(posted).toHaveLength(1);
  expect(posted[0]).not.toContain("model_provider");
  expect(posted[0]).not.toMatch(/fal\.ai|"fal"/);
  const width = info.project.name === "mobile" ? 390 : 1280;
  await page.screenshot({ path: `/opt/cursor/artifacts/blockout-result-${width}.png` });
});
