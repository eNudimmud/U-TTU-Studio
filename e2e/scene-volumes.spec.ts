import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";

// Invented volumes. The text step is local: nothing is billed, Comfy is never called.
test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } });

const DIR = "docs/preuves/scene-volumes";
const TERRACE = "un toit en terrasse la nuit, deux chaises, une table, quelqu'un debout près du garde-corps";
const KITCHEN = {
  en: "a small kitchen, a fridge on the left, a person at the sink",
  de: "Eine kleine Küche, ein Kühlschrank links, eine Person am Spülbecken",
  es: "Una cocina pequeña, una nevera a la izquierda, una persona en el fregadero",
} as const;

const SHEET: Record<string, string> = {
  fr: "Un vrai lieu en décor",
  en: "A real place as your set",
  de: "Ein echter Ort als Kulisse",
  es: "Un lugar real como decorado",
};

test.beforeAll(() => mkdirSync(DIR, { recursive: true }));
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "this file sets 390 and 1280 itself");
});

async function openTool(page: Page, locale: "fr" | "en" | "de" | "es") {
  await page.addInitScript(value => localStorage.setItem("u-ttu-locale", value), locale);
  await page.context().addCookies([{ name: "u-ttu-locale", value: locale, url: "http://127.0.0.1:3000" }]);
  const banned: string[] = [];
  page.on("request", request => {
    if (/fal\.ai|api\.fal\.run|openai\.com|anthropic\.com/i.test(request.url())) banned.push(request.url());
  });
  await page.goto("about:blank");
  await page.goto("/studio#outils/reperage");
  await page.locator("[data-rep3d-open]").click();
  const sheet = page.getByRole("dialog", { name: SHEET[locale] });
  await expect(sheet).toBeVisible();
  return { sheet, banned };
}

async function shot(page: Page, name: string) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined)))));
  await page.screenshot({ path: `${DIR}/${name}.png` });
}

async function build(page: Page, text: string) {
  await page.locator("[data-invent-text]").fill(text);
  await page.locator("[data-invent-build]").click();
  await expect(page.locator(".u-rep3d")).toHaveAttribute("data-invent", "work", { timeout: 20_000 });
  await expect(page.locator("[data-volume-stage]")).toHaveAttribute("data-volume-ready", "1", { timeout: 20_000 });
}

test("a description outside the chips builds that scene, in French and English", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet, banned } = await openTool(page, "fr");
  await expect(sheet.getByRole("heading", { level: 1 })).toHaveText("Transforme un lieu, ou une idée, en décor");
  await expect(sheet.locator("[data-invent-free='yes']")).toContainText("Gratuit");
  await expect(sheet.locator("footer")).toHaveCount(0);
  await expect(sheet.locator("[data-rep3d-file]")).toHaveCount(1);
  await shot(page, "fr-1280-empty");

  await sheet.locator("[data-invent-chip='alley']").click();
  await expect(sheet.locator("[data-invent-text]")).toHaveValue(/ruelle/);
  await expect(sheet).toHaveAttribute("data-invent", "form");

  await sheet.locator("[data-invent-text]").fill(TERRACE);
  await expect(sheet.locator("[data-invent-build]")).toHaveClass(/u-rv-primary/);
  await expect(sheet.locator("[data-invent-build]")).toBeEnabled();
  await shot(page, "fr-1280-typed");
  await sheet.locator("[data-invent-build]").click();
  await expect(sheet).toHaveAttribute("data-invent", "work");
  await expect(sheet.locator("[data-volume-stage]")).toHaveAttribute("data-volume-ready", "1", { timeout: 20_000 });
  await expect(sheet.locator("[data-volume-piece='car']")).toHaveCount(0);
  await expect(sheet.locator("[data-volume-piece='table']")).toHaveCount(1);
  await expect(sheet.locator("[data-volume-piece='chair']")).toHaveCount(2);
  await expect(sheet.locator("[data-volume-piece='person']")).toHaveCount(1);
  await expect(sheet.locator("[data-volume-label]")).toHaveText("un toit en terrasse la nuit");
  await expect(sheet.locator("[data-volume-label]")).not.toContainText("…");
  const stage = sheet.locator("[data-volume-stage]");
  await expect(stage).toHaveAttribute("data-night", "1");
  await expect(stage).toHaveAttribute("data-indoor", "0");
  const span = Number(await stage.getAttribute("data-span"));
  expect(span).toBeGreaterThan(0.45);
  expect(span).toBeLessThan(0.9);
  await expect(sheet.locator("[data-volume-suggest]")).toHaveCount(2);
  const suggestions = await sheet.locator("[data-volume-suggest]").allTextContents();
  expect(suggestions.join(" | ")).not.toBe("Rapproche le personnage | Ajoute un lampadaire à droite");
  await expect(sheet.locator("[data-volume-hint]")).toContainText("objet");
  await shot(page, "fr-1280-built");
  expect(banned).toEqual([]);
});

test("drag moves the piece and the gold mark is a cross on the floor", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet } = await openTool(page, "fr");
  await build(page, TERRACE);
  const stage = sheet.locator("[data-volume-stage]");
  await sheet.locator("[data-volume-piece='table']").click();
  await expect.poll(async () => stage.getAttribute("data-pos")).not.toBe("");
  const before = await stage.getAttribute("data-pos");
  const box = await stage.boundingBox();
  expect(box).toBeTruthy();
  const selX = Number(await stage.getAttribute("data-sel-x"));
  const selY = Number(await stage.getAttribute("data-sel-y"));
  const startX = box!.x + selX * box!.width;
  const startY = box!.y + selY * box!.height;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 70, startY + 24, { steps: 8 });
  await expect(stage).toHaveAttribute("data-gizmo", "cross");
  expect(Number(await stage.getAttribute("data-gizmo-y"))).toBeLessThan(0.2);
  await shot(page, "fr-1280-dragged");
  await page.mouse.up();
  await expect(stage).toHaveAttribute("data-gizmo", "");
  await expect.poll(async () => stage.getAttribute("data-pos")).not.toBe(before);

  await sheet.locator("[data-volume-piece='person']").click();
  await expect.poll(async () => stage.getAttribute("data-head-y")).not.toBe("0");
  const person = await stage.boundingBox();
  const px = Number(await stage.getAttribute("data-sel-x"));
  const py = Number(await stage.getAttribute("data-sel-y"));
  await page.mouse.move(person!.x + px * person!.width, person!.y + py * person!.height);
  await page.mouse.down();
  await page.mouse.move(person!.x + px * person!.width + 30, person!.y + py * person!.height + 16, { steps: 4 });
  await expect(stage).toHaveAttribute("data-gizmo", "cross");
  expect(Number(await stage.getAttribute("data-gizmo-y"))).toBeLessThan(0.2);
  expect(Number(await stage.getAttribute("data-head-y"))).toBeGreaterThan(1);
  await page.mouse.up();

  for (const kind of ["chair", "fridge"] as const) {
    if (await sheet.locator(`[data-volume-piece='${kind}']`).count()) {
      await sheet.locator(`[data-volume-piece='${kind}']`).first().click();
      const host = await stage.boundingBox();
      const x = Number(await stage.getAttribute("data-sel-x"));
      const y = Number(await stage.getAttribute("data-sel-y"));
      await page.mouse.move(host!.x + x * host!.width, host!.y + y * host!.height);
      await page.mouse.down();
      await page.mouse.move(host!.x + x * host!.width + 24, host!.y + y * host!.height + 12, { steps: 3 });
      await expect(stage).toHaveAttribute("data-gizmo", "cross");
      expect(Number(await stage.getAttribute("data-head-y"))).toBeGreaterThan(0.4);
      await page.mouse.up();
    }
  }

  const cam = await stage.getAttribute("data-cam");
  const cornerX = box!.x + 18;
  const cornerY = box!.y + 18;
  await page.mouse.move(cornerX, cornerY);
  await page.mouse.down();
  await page.mouse.move(cornerX + 90, cornerY + 20, { steps: 6 });
  const pointer = await stage.getAttribute("data-pointer");
  await page.mouse.up();
  if (pointer === "orbit") expect(await stage.getAttribute("data-cam")).not.toBe(cam);
});

test("a correction updates the scene, and an unclear sentence does not", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet } = await openTool(page, "fr");
  await build(page, TERRACE);
  const before = await sheet.locator("[data-volume-piece]").allTextContents();
  await sheet.locator("[data-volume-suggest='closer']").click();
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText("déplacé", { timeout: 15_000 });
  await expect(sheet.locator("[data-volume-suggest]")).toHaveCount(2);
  const afterMove = (await sheet.locator("[data-volume-suggest]").allTextContents()).join(" ");
  expect(afterMove).not.toContain("lampadaire");
  await sheet.locator("[data-volume-input]").fill("Ajoute une plante près de la table");
  await sheet.locator("[data-volume-send]").click();
  await expect(sheet.locator("[data-volume-piece='plant']")).toHaveCount(1, { timeout: 15_000 });
  const next = (await sheet.locator("[data-volume-suggest]").allTextContents()).join(" | ");
  expect(next).not.toBe(afterMove);
  await shot(page, "fr-1280-corrected");

  const kept = await sheet.locator("[data-volume-piece]").allTextContents();
  await sheet.locator("[data-volume-input]").fill("fais pleuvoir des diamants");
  await sheet.locator("[data-volume-send]").click();
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText("pas compris", { timeout: 15_000 });
  await expect(sheet.locator("[data-volume-piece]")).toHaveText(kept);
  expect(await sheet.locator("[data-volume-piece='plant']").count()).toBe(1);
  expect(before.join(",")).not.toBe((await sheet.locator("[data-volume-piece]").allTextContents()).join(","));

  await page.route("**/api/volumes", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ ok: true, scene: { label: "vide" }, billed: false, model: "hidden" }),
  }));
  await sheet.locator("[data-volume-input]").fill("rapproche la table");
  await sheet.locator("[data-volume-send]").click();
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText("pas pu lire", { timeout: 15_000 });
  await expect(sheet.locator("[data-volume-piece='plant']")).toHaveCount(1);
  await expect(sheet).not.toContainText("hidden");
  await expect(sheet).not.toContainText("fal");
  await expect(sheet).not.toContainText("Mira");
  await expect(sheet).not.toContainText("AAA");
});

test("the workshop fits at 390 and the last exchange stays above the footer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet } = await openTool(page, "fr");
  await shot(page, "fr-390-empty");
  await sheet.locator("[data-invent-text]").fill(TERRACE);
  await shot(page, "fr-390-typed");
  await build(page, TERRACE);
  const width = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(width.scroll).toBe(390);
  expect(width.inner).toBe(390);
  const bubble = sheet.locator("[data-volume-bubble='last']");
  const foot = sheet.locator(".u-rv-foot");
  const first = await bubble.boundingBox();
  const footBox = await foot.boundingBox();
  expect(first && footBox).toBeTruthy();
  const sliced = first!.y < footBox!.y && first!.y + first!.height > footBox!.y - 8;
  expect(sliced).toBe(false);
  await page.evaluate(() => {
    const scroller = document.querySelector(".u-rv-body");
    const bar = document.querySelector(".u-rv-foot");
    const last = document.querySelector("[data-volume-bubble='last']");
    const field = document.querySelector("[data-volume-input]");
    if (!(scroller instanceof HTMLElement) || !bar || !last || !field) return;
    const limit = bar.getBoundingClientRect().top - 16;
    const bottom = Math.max(last.getBoundingClientRect().bottom, field.getBoundingClientRect().bottom);
    if (bottom > limit) scroller.scrollTop += bottom - limit + 2;
  });
  const pad = await page.evaluate(() => {
    const body = document.querySelector(".u-rv-body");
    const bar = document.querySelector(".u-rv-foot");
    if (!(body instanceof HTMLElement) || !bar) return 0;
    return parseFloat(getComputedStyle(body).paddingBottom) - bar.getBoundingClientRect().height;
  });
  expect(pad).toBeGreaterThanOrEqual(16);
  await expectAboveFooter(page);
  await shot(page, "fr-390-built");

  await sheet.locator("[data-volume-input]").fill("rapproche la table");
  await sheet.locator("[data-volume-send]").click();
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText("déplacé", { timeout: 15_000 });
  await expectAboveFooter(page);
  await shot(page, "fr-390-corrected");
  const still = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(still).toBe(390);

  await sheet.locator("[data-volume-piece='table']").click();
  const stage = sheet.locator("[data-volume-stage]");
  await stage.scrollIntoViewIfNeeded();
  await expect.poll(async () => stage.getAttribute("data-pos")).not.toBe("");
  const host = await stage.boundingBox();
  const x = Number(await stage.getAttribute("data-sel-x"));
  const y = Number(await stage.getAttribute("data-sel-y"));
  await page.mouse.move(host!.x + x * host!.width, host!.y + y * host!.height);
  await page.mouse.down();
  await page.mouse.move(host!.x + x * host!.width + 36, host!.y + y * host!.height + 16, { steps: 4 });
  await expect(stage).toHaveAttribute("data-gizmo", "cross");
  await shot(page, "fr-390-dragged");
  await page.mouse.up();
  await sheet.locator("[data-volume-next]").click();
  await expect(sheet).toHaveAttribute("data-rep3d-step", "2", { timeout: 20_000 });
  await expect(sheet).toHaveAttribute("data-invent", "camera");
  const hint = sheet.locator("[data-rep3d-hint]");
  if (await hint.count()) await hint.click();
  await shot(page, "fr-390-handoff");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("at 1280 the actions stay on one line and the handoff opens the camera", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet } = await openTool(page, "fr");
  await build(page, TERRACE);
  const stageBox = await sheet.locator(".u-vol-stage").boundingBox();
  const listBox = await sheet.locator("[data-volume-piece='table']").boundingBox();
  expect(stageBox && listBox).toBeTruthy();
  expect(listBox!.x).toBeGreaterThan(stageBox!.x + stageBox!.width - 8);
  await sheet.locator("[data-volume-piece='table']").click();
  const acts = sheet.locator("[data-volume-act]");
  await expect(acts).toHaveCount(7);
  const boxes = await acts.evaluateAll(nodes => nodes.map(node => {
    const box = node.getBoundingClientRect();
    return { y: Math.round(box.y), right: box.x + box.width, text: node.textContent || "" };
  }));
  const card = await sheet.locator(".u-vol-acts").boundingBox();
  expect(card).toBeTruthy();
  for (const item of boxes) {
    expect(Math.abs(item.y - boxes[0].y)).toBeLessThanOrEqual(2);
    expect(item.right).toBeLessThanOrEqual(card!.x + card!.width + 1);
  }
  expect(boxes.some(item => item.text.includes("Enlever"))).toBe(true);
  await sheet.locator("[data-volume-add]").click();
  await sheet.locator("[data-volume-add-kind='plant']").click();
  await expect(sheet.locator("[data-volume-piece='plant']")).toHaveCount(1);
  await sheet.locator("[data-volume-piece='plant']").click();
  const again = await sheet.locator("[data-volume-act]").evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().y));
  expect(Math.max(...again) - Math.min(...again)).toBeLessThanOrEqual(2);

  const foot = await sheet.locator(".u-rv-foot").boundingBox();
  const input = await sheet.locator("[data-volume-input]").boundingBox();
  expect(input!.y + input!.height).toBeLessThanOrEqual(foot!.y);

  await sheet.locator("[data-volume-next]").click();
  await expect(sheet).toHaveAttribute("data-rep3d-step", "2", { timeout: 20_000 });
  await expect(sheet).toHaveAttribute("data-invent", "camera");
  await expect(sheet).toHaveAttribute("data-rep3d-state", "ready");
  await expect(sheet.locator("[data-rep3d-stage]")).toHaveAttribute("data-volume-dist", /^(?:[4-9]|1[0-4])$/, { timeout: 5_000 });
  await expect(sheet.locator("[data-rep3d-place]")).toContainText("un toit en terrasse la nuit");
  await expect(sheet.locator("[data-rep3d-capture]")).toBeVisible();
  const hint = sheet.locator("[data-rep3d-hint]");
  if (await hint.count()) await hint.click();
  const intro = sheet.locator("[data-rep3d-intro-dismiss]");
  if (await intro.count()) await intro.click();
  await shot(page, "fr-1280-handoff");

  await sheet.locator("[data-rep3d-lead='back']").click();
  await expect(sheet).toHaveAttribute("data-invent", "work");
  await expect(sheet.locator("[data-volume-piece='table']")).toHaveCount(1);
});

test("English, German and Spanish use the same tool", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const english = await openTool(page, "en");
  await expect(english.sheet.getByRole("heading", { level: 1 })).toHaveText("Turn a place, or an idea, into a set");
  await shot(page, "en-1280-empty");
  await english.sheet.locator("[data-invent-text]").fill(KITCHEN.en);
  await shot(page, "en-1280-typed");
  await build(page, KITCHEN.en);
  await expect(english.sheet.locator("[data-volume-piece='fridge']")).toHaveCount(1);
  await expect(english.sheet.locator("[data-volume-piece='sink']")).toHaveCount(1);
  await expect(english.sheet.locator("[data-volume-piece='person']")).toHaveCount(1);
  await expect(english.sheet.locator("[data-volume-piece='car']")).toHaveCount(0);
  const stage = english.sheet.locator("[data-volume-stage]");
  await expect(stage).toHaveAttribute("data-indoor", "1");
  await expect(stage).toHaveAttribute("data-night", "0");
  expect(Number(await stage.getAttribute("data-sink-px"))).toBeGreaterThan(16);
  expect(Number(await stage.getAttribute("data-person-px"))).toBeGreaterThan(16);
  const kitchenSpan = Number(await stage.getAttribute("data-span"));
  expect(kitchenSpan).toBeGreaterThan(0.45);
  expect(kitchenSpan).toBeLessThan(0.9);
  await expect(english.sheet.locator("[data-volume-hint]")).toContainText("object");
  await expect(english.sheet.locator("[data-volume-label]")).toHaveText("a small kitchen");
  const ideas = (await english.sheet.locator("[data-volume-suggest]").allTextContents()).join(" | ");
  expect(ideas).not.toContain("lamp post");
  expect(ideas).toContain("fridge");
  await shot(page, "en-1280-built");
  await english.sheet.locator("[data-volume-piece='fridge']").click();
  const host = await stage.boundingBox();
  const x = Number(await stage.getAttribute("data-sel-x"));
  const y = Number(await stage.getAttribute("data-sel-y"));
  await page.mouse.move(host!.x + x * host!.width, host!.y + y * host!.height);
  await page.mouse.down();
  await page.mouse.move(host!.x + x * host!.width + 36, host!.y + y * host!.height + 12, { steps: 4 });
  await expect(stage).toHaveAttribute("data-gizmo", "cross");
  await shot(page, "en-1280-dragged");
  await page.mouse.up();
  await english.sheet.locator("[data-volume-input]").fill("Move the person closer");
  await english.sheet.locator("[data-volume-send]").click();
  await expect(english.sheet.locator("[data-volume-bubble='last']")).toContainText("moved", { timeout: 15_000 });
  await shot(page, "en-1280-corrected");
  await english.sheet.locator("[data-volume-next]").click();
  await expect(english.sheet).toHaveAttribute("data-rep3d-step", "2");
  await expect(english.sheet.locator("[data-rep3d-capture]")).toHaveText("Next: create the set");
  const hint = english.sheet.locator("[data-rep3d-hint]");
  if (await hint.count()) await hint.click();
  await shot(page, "en-1280-handoff");

  await page.setViewportSize({ width: 390, height: 844 });
  const narrow = await openTool(page, "en");
  await shot(page, "en-390-empty");
  await narrow.sheet.locator("[data-invent-text]").fill(KITCHEN.en);
  await shot(page, "en-390-typed");
  await build(page, KITCHEN.en);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await expect(narrow.sheet.locator("[data-volume-hint]")).toContainText("object");
  await shot(page, "en-390-built");
  await narrow.sheet.locator("[data-volume-piece='person']").click();
  const narrowStage = narrow.sheet.locator("[data-volume-stage]");
  await narrowStage.scrollIntoViewIfNeeded();
  await expect.poll(async () => narrowStage.getAttribute("data-pos")).not.toBe("");
  const narrowHost = await narrowStage.boundingBox();
  const nx = Number(await narrowStage.getAttribute("data-sel-x"));
  const ny = Number(await narrowStage.getAttribute("data-sel-y"));
  await page.mouse.move(narrowHost!.x + nx * narrowHost!.width, narrowHost!.y + ny * narrowHost!.height);
  await page.mouse.down();
  await page.mouse.move(narrowHost!.x + nx * narrowHost!.width + 28, narrowHost!.y + ny * narrowHost!.height + 12, { steps: 4 });
  await expect(narrowStage).toHaveAttribute("data-gizmo", "cross");
  await shot(page, "en-390-dragged");
  await page.mouse.up();
  await narrow.sheet.locator("[data-volume-input]").fill("Move the person closer");
  await narrow.sheet.locator("[data-volume-send]").click();
  await expect(narrow.sheet.locator("[data-volume-bubble='last']")).toContainText("moved", { timeout: 15_000 });
  await shot(page, "en-390-corrected");
  await narrow.sheet.locator("[data-volume-next]").click();
  await expect(narrow.sheet).toHaveAttribute("data-rep3d-step", "2");
  await shot(page, "en-390-handoff");

  for (const locale of ["de", "es"] as const) {
    for (const size of [{ width: 1280, height: 800, tag: "1280" }, { width: 390, height: 844, tag: "390" }] as const) {
      await page.setViewportSize(size);
      const opened = await openTool(page, locale);
      await opened.sheet.locator("[data-invent-text]").fill(KITCHEN[locale]);
      await build(page, KITCHEN[locale]);
      await expect(opened.sheet.locator("[data-volume-piece='fridge']")).toHaveCount(1);
      await expect(opened.sheet.locator("[data-volume-piece='sink']")).toHaveCount(1);
      const hint = locale === "de" ? "Objekt" : "objeto";
      await expect(opened.sheet.locator("[data-volume-hint]")).toContainText(hint);
      if (size.tag === "390") expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
      const html = await opened.sheet.locator(".u-vol-screen").evaluate(node => node.innerHTML);
      expect(html).not.toMatch(/\bfal\b|fal\.ai|model_provider|\bMira\b|\bAAA\b|\bmodel\b/i);
      await shot(page, `${locale}-${size.tag}-built`);
    }
  }
});

async function expectAboveFooter(page: Page) {
  const fit = await page.evaluate(() => {
    const bar = document.querySelector(".u-rv-foot");
    const last = document.querySelector("[data-volume-bubble='last']");
    const field = document.querySelector("[data-volume-input]");
    if (!bar || !last || !field) return false;
    const limit = bar.getBoundingClientRect().top - 1;
    return last.getBoundingClientRect().bottom <= limit && field.getBoundingClientRect().bottom <= limit;
  });
  expect(fit).toBe(true);
}
