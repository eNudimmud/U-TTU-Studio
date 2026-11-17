import { expect, test } from "@playwright/test";
import { modelPrice, modelPriceLabel } from "../src/lib/outils/model-label";
import { outilParId } from "../src/lib/outils/catalogue";
import { readFileSync } from "node:fs";
import { simulateComfy } from "./helpers/simulate-comfy";
import { findTask, optionOf, taskWith } from "./helpers/tools-page";

const CARDS = ["ret-relight", "ret-effacer-texte", "dec-fond", "ret-remplir", "dec-structure", "vid-continuer", "vid-avatar"] as const;

test("an imported shot stays in the assembled continuation and has no stale Luma id", async ({ page }) => {
  test.skip(process.env.NEXT_PUBLIC_GPU_QUEUE === "on", "credits build required");
  test.setTimeout(180_000);
  await simulateComfy(page);
  const seed = readFileSync("e2e/fixtures/prise-5s-vp9.mp4");
  const extended = readFileSync("e2e/fixtures/prise-10s-vp9.mp4");
  let posts = 0;
  await page.route(/\/api\/router\/v2\/models\/luma_2\/ray-3\.2\//, async route => {
    const url = route.request().url();
    if (url.endsWith("/requests") && route.request().method() === "POST") {
      posts += 1;
      const body = route.request().postDataJSON();
      if (posts === 1) expect(body.video.start_frame.data).toBeTruthy();
      else expect(body.video.start_frame.generation_id).toBe("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
      return route.fulfill({ status: 201, json: { request_id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc" } });
    }
    if (url.endsWith("/status")) return route.fulfill({ json: { status: "COMPLETED" } });
    return route.fulfill({ contentType: "video/mp4", body: posts === 1 ? seed : extended, headers: { "x-uttu-generation-id": posts === 1 ? "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" : "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", "x-comfy-credits-used": posts === 1 ? "12.66" : "31.65" } });
  });
  await page.goto("/studio/legacy#outils/vid-continuer");
  const panel = page.locator("[data-tool-model=vid-continuer]");
  await panel.locator('input[type=file]').setInputFiles("e2e/fixtures/genjutsu-3s.mp4");
  await panel.locator("[data-tool-go]").click();
  await expect(panel.locator("[data-tool-ask]")).toBeVisible();
  expect(posts).toBe(0);
  await panel.locator("[data-tool-confirm]").click();
  await expect(panel.locator("[data-tool-done]")).toBeVisible({ timeout: 120_000 });
  expect(posts).toBe(2);
  const result = await page.evaluate(async () => {
    const rows = await new Promise<{ path: string; text?: string; blob?: Blob }[]>((resolve, reject) => {
      const open = indexedDB.open("uttu-coffre", 1);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const request = db.transaction("files", "readonly").objectStore("files").getAll();
        request.onsuccess = () => { resolve(request.result); db.close(); };
        request.onerror = () => reject(request.error);
      };
    });
    const note = rows.find(row => /vid-continuer.*-joined\.md$/.test(row.path));
    const video = rows.find(row => /vid-continuer.*-joined\.(mp4|webm)$/.test(row.path));
    if (!video?.blob) return { note: note?.text, seconds: 0 };
    const url = URL.createObjectURL(video.blob);
    const seconds = await new Promise<number>(resolve => {
      const el = document.createElement("video");
      el.onloadedmetadata = () => resolve(el.duration);
      el.onerror = () => resolve(0);
      el.src = url;
    });
    URL.revokeObjectURL(url);
    return { note: note?.text, seconds };
  });
  expect(result.note).toBeTruthy();
  expect(result.note).not.toContain("luma:");
  expect(result.seconds).toBeCloseTo(8, 0);
});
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
    const search = hub.locator("[data-tools-search]");
    // A variant (ret-relight) is listed under its open-weights intent; the others must not be listed at all.
    for (const id of CARDS.filter(id => optionOf(id) === id)) {
      await search.fill(taskWith(id).title.en);
      await expect(hub.locator("[data-tools-results]")).toBeVisible();
      await expect(hub.locator(`[data-task-cards~="${id}"]`)).toHaveCount(0);
    }
    await expect(await findTask(page, "ret-eclairer-ouvert")).toBeVisible();
    return;
  }
  for (const id of CARDS) {
    await (await findTask(page, id)).click();
    const option = page.locator(`[data-task-option="${optionOf(id)}"]`);
    await expect(option).toBeVisible();
    const box = await option.boundingBox();
    expect(box && box.height >= 44 && box.width >= 44).toBe(true);
    await page.keyboard.press("Escape");
    await expect(page.locator("[data-task-sheet]")).toHaveCount(0);
  }
  await expect(await findTask(page, "ret-detourer")).toBeVisible();
  await page.goto("/studio/legacy#outils/ret-relight");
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
