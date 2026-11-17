import { expect, test, type Locator } from "@playwright/test";
import { simulateComfy } from "./helpers/simulate-comfy";
import { taskWith } from "./helpers/tools-page";

const STILL = "e2e/fixtures/reperage-terrain.png";
const CLIP = "e2e/fixtures/prise-5s-vp9.mp4";

const TOOLS: { id: string; text?: string; images?: number; video?: boolean; mask?: boolean; maskVideo?: boolean; select?: boolean }[] = [
  { id: "ret-effacer-masque", images: 1, mask: true },
  { id: "ret-ajouter", images: 1, text: "A white cup on the table" },
  { id: "ret-remplacer-objet", images: 1, text: "Replace the lamp with a fern" },
  { id: "ret-recolorier", images: 1, text: "deep green", select: true },
  { id: "ret-restaurer", images: 1 },
  { id: "cast-essayage", images: 2, text: "The coat over the scarf" },
  { id: "dec-croquis", images: 1, text: "Rooftops at dawn" },
  { id: "dec-style", images: 1, text: "A stone quay at night" },
  { id: "dec-transfert", images: 2, text: "The same room at night" },
  { id: "mont-titre", text: "The word Uttu" },
  { id: "vid-effacer-video", video: true, maskVideo: true },
  { id: "vid-fond-video", video: true },
  { id: "vid-vert", video: true },
  { id: "vid-fond-remplacer", video: true, images: 1 },
  { id: "vid-omni", images: 2, text: "A figure stands on the quay" },
  { id: "3d-point", images: 1 },
];

async function paint(panel: Locator) {
  const board = panel.locator("[data-mask-board]");
  await board.scrollIntoViewIfNeeded();
  await expect.poll(() => board.evaluate(node => (node as HTMLCanvasElement).width)).toBeGreaterThan(8);
  await board.evaluate(node => {
    const canvas = node as HTMLCanvasElement;
    const pen = canvas.getContext("2d");
    if (!pen) return;
    pen.fillStyle = "#ffffff";
    pen.fillRect(0, 0, canvas.width, canvas.height);
  });
  await board.dispatchEvent("pointerup", { bubbles: true, clientX: 8, clientY: 8, pointerId: 1 });
}

test("each new credits tool quotes a price and completes a mocked run", async ({ page }) => {
  test.skip(process.env.NEXT_PUBLIC_GPU_QUEUE === "on", "credits build required");
  test.setTimeout(480_000);
  await simulateComfy(page);
  await page.route(/\/api\/router\//, async route => {
    const url = route.request().url();
    if (url.includes("/upload")) return route.fulfill({ json: { download_url: "https://storage.googleapis.com/partner-nodes-assets/file.jpg" } });
    if (url.includes("/customers/")) return route.fallback();
    if (route.request().method() === "POST" && /\/requests$/.test(url)) {
      return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ request_id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee", estimate: { credits: 6.03 } }) });
    }
    if (url.endsWith("/status")) return route.fulfill({ json: { status: "COMPLETED" } });
    if (url.includes("recraft")) return route.fulfill({ contentType: "image/svg+xml", body: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 8 8\"></svg>" });
    if (url.includes("stable-point-aware-3d")) return route.fulfill({ contentType: "model/gltf-binary", body: Buffer.from([0x67, 0x6c, 0x54, 0x46, 0, 0, 0, 0]) });
    if (/video-edit|kling-v3-omni|veo-3/.test(url)) return route.fulfill({ contentType: "video/mp4", body: Buffer.from("fake") });
    return route.fulfill({ contentType: "image/png", body: Buffer.from("png") });
  });
  for (const tool of TOOLS) {
    await page.goto(`/studio/legacy#outils/${tool.id}`);
    const panel = page.locator(`[data-tool-model="${tool.id}"]`);
    await expect(panel).toBeVisible();
    await expect(panel.locator("[data-model-current]")).toContainText(/crédits estimés/);
    await expect(panel.locator("[data-model-current]")).not.toContainText(/\bfal\b|Mira|\bAAA\b/i);
    if (tool.images) await panel.locator("[data-outil-file=image] input[type=file]").setInputFiles(STILL);
    if (tool.images === 2) await panel.locator("[data-outil-file=image2] input[type=file]").setInputFiles(STILL);
    if (tool.video) await panel.locator("[data-outil-file=video] input[type=file]").setInputFiles(CLIP);
    if (tool.maskVideo) await panel.locator("[data-outil-file=mask-video] input[type=file]").setInputFiles(CLIP);
    if (tool.text) await panel.locator("textarea").first().fill(tool.text);
    if (tool.select) await panel.locator("[data-tool-step=select] textarea").fill("the armchair");
    if (tool.mask) await paint(panel);
    if (tool.video) await expect(panel.locator("[data-tool-go] .u-tool-go-cost")).toContainText(/crédits/, { timeout: 20_000 });
    const go = panel.locator("[data-tool-go]");
    const box = await go.boundingBox();
    expect(box && box.height >= 44 && box.width >= 44).toBe(true);
    await go.click();
    await expect(panel.locator("[data-tool-ask]")).toBeVisible();
    await panel.locator("[data-tool-confirm]").click();
    await expect(panel.locator("[data-tool-done]")).toBeVisible({ timeout: 30_000 });
  }
  await page.goto("/studio/legacy#outils/vid-veo");
  const veo = page.locator("[data-tool-model=vid-veo]");
  await expect(veo.locator("[data-model-current]")).toContainText(/crédits estimés/);
  await expect(veo.locator("[data-outil-input=veo-last]")).toBeVisible();
  const last = veo.locator("[data-outil-input=veo-last] input[type=file]");
  const lastBox = await veo.locator("[data-outil-file=veo-last]").boundingBox();
  expect(lastBox && lastBox.height >= 44).toBe(true);
  await veo.locator("[data-outil-file=veo-first] input[type=file]").setInputFiles(STILL);
  await last.setInputFiles(STILL);
  await veo.locator("textarea").fill("The camera eases forward");
  await veo.locator("[data-tool-go]").click();
  await veo.locator("[data-tool-confirm]").click();
  await expect(veo.locator("[data-tool-done]")).toBeVisible({ timeout: 30_000 });
});

test("the new cards stay off the open-weights grid", async ({ page }) => {
  test.skip(process.env.NEXT_PUBLIC_GPU_QUEUE !== "on", "open-weights build required");
  await page.goto("/studio/legacy#outils/tous");
  const hub = page.locator("[data-studio-entry]");
  await expect(hub).toBeVisible();
  for (const tool of TOOLS) {
    await hub.locator("[data-tools-search]").fill(taskWith(tool.id).title.en);
    await expect(hub.locator("[data-tools-results]")).toBeVisible();
    await expect(hub.locator(`[data-task-cards~="${tool.id}"]`)).toHaveCount(0);
  }
});
