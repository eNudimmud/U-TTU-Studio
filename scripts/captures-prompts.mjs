// Captures of a style card detail (the exact text Copy and « Use in the bar » send) and of the glossary
// card after Copy, in both skins at 390×844 and 1280×800. Usage: node scripts/captures-prompts.mjs [baseUrl]
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const base = process.argv[2] ?? "http://127.0.0.1:3000";
const out = "docs/production/captures";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
for (const skin of ["cinema", "anime"]) for (const [width, height] of [[390, 844], [1280, 800]]) {
  const tag = `${skin}-${width}x${height}`;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });
  const page = await context.newPage();
  const id = skin === "cinema" ? "industrial-realism" : "stop-motion";
  // In-studio library: the style detail shows the exact copied text.
  await page.goto(`${base}/studio?u=${skin}`, { waitUntil: "networkidle" });
  await page.locator("[data-topbar] [data-promptotheque]").click();
  await page.locator("[data-library-sheet] [data-library-shelf=styles]").click();
  await page.locator("[data-library-sheet] .ps-library input[type=search]").fill(skin === "cinema" ? "industrial" : "stop motion");
  await page.locator("[data-library-sheet] .ps-style-card").first().click();
  const textarea = page.locator(".ps-recipe textarea");
  await textarea.waitFor();
  await textarea.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/style-detail-${tag}.jpg`, type: "jpeg", quality: 80 });
  // Glossary card after Copy; the clipboard text is printed for the record.
  await page.goto(`${base}/glossary?u=${skin}&cat=${skin}`, { waitUntil: "networkidle" });
  await page.locator("[data-glossary-search]").fill(skin === "cinema" ? "industrial" : "stop motion");
  await page.locator(`[data-glossary-copy=${id}]`).click();
  await page.locator("[data-glossary-status]").waitFor();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/style-copied-${tag}.jpg`, type: "jpeg", quality: 80 });
  if (width === 1280) console.log(`--- ${skin} ${id} clipboard ---\n${await page.evaluate(() => navigator.clipboard.readText())}`);
  await context.close();
}
await browser.close();
