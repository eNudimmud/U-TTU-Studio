import type { Page } from "@playwright/test";
import { simulateDirection } from "../../src/lib/storyweave/direction-sim.ts";

/** The text job answers the generic direction schema. Image and video jobs stay on the Comfy stand-in. */
export async function simulateDirectionModel(page: Page) {
  const answers = new Map<string, string>();
  await page.route(/\/studio-agent\/direction$/, async route => {
    const body = route.request().postDataJSON() as { user?: string } | null;
    const text = simulateDirection(String(body?.user ?? ""));
    return route.fulfill({
      json: { ok: true, text, code: "ok", billed: true, credits: 0.4, measured: true, idempotency: "e2e-direction", cloudFallback: false },
    });
  });
  await page.route(/\/api\/prompt$/, async route => {
    const graph = (route.request().postDataJSON()?.prompt ?? {}) as Record<string, { class_type?: string; inputs?: { prompt?: string } }>;
    const node = Object.values(graph).find(item => item?.class_type === "TextGenerate");
    if (!node) return route.fallback();
    const id = `dir-${answers.size + 1}`;
    answers.set(id, simulateDirection(String(node.inputs?.prompt ?? "")));
    return route.fulfill({ json: { prompt_id: id, node_errors: {} } });
  });
  await page.route(/\/api\/job\/([^/]+)\/status$/, async route => {
    const id = /job\/([^/]+)\/status/.exec(route.request().url())?.[1] ?? "";
    if (!answers.has(id)) return route.fallback();
    return route.fulfill({ json: { status: "success" } });
  });
  await page.route(/\/api\/jobs\/([^/?]+)$/, async route => {
    const id = route.request().url().split("/").pop()?.split("?")[0] ?? "";
    const text = answers.get(id);
    if (!text) return route.fallback();
    return route.fulfill({ json: { status: "success", outputs: { "3": { text: [text] } } } });
  });
}
