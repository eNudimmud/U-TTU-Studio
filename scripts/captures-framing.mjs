// Framing · shots captures, in both skins at the four checked sizes:
// the /glossary framing tab, the moving examples (frozen at 2 s) and a card detail, and the prompt library opened over the studio from the
// top-bar link (same state in both skins: the bar holds one sentence, then a pan card goes to the bar).
// Usage: node scripts/captures-framing.mjs [baseUrl] [all|studio|glossary]
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const base = process.argv[2] ?? "http://127.0.0.1:3000";
const only = process.argv[3] ?? "all";
const out = "docs/framing/captures";
await mkdir(out, { recursive: true });
const sizes = [[390, 844], [844, 390], [1024, 600], [1280, 800]];
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const problems = [];

function audit() {
  const issues = [];
  // With a modal open, only what is on top can be touched.
  const top = [...document.querySelectorAll("dialog[open]")].at(-1);
  const inScope = node => !top || top.contains(node) || node.closest("dialog[open]");
  const doc = document.scrollingElement;
  if (doc.scrollWidth > window.innerWidth + 1) issues.push(`page scrolls sideways (${doc.scrollWidth} > ${window.innerWidth})`);
  for (const node of document.querySelectorAll("h2, h3, .g-family, .g-blurb, .fr-clip-tag, .fr-terms dd, .fr-variant-picks button, .fr-actions button, .g-universe button, .fr-shelf button, .ps-style-card h3")) {
    const box = node.getBoundingClientRect();
    if (!box.width || !inScope(node)) continue;
    if (node.scrollWidth > node.clientWidth + 2 && getComputedStyle(node).overflow !== "hidden") issues.push(`text overflows: ${node.className || node.tagName} "${node.textContent.trim().slice(0, 40)}"`);
    const dialog = node.closest("dialog");
    const frame = dialog ? dialog.getBoundingClientRect() : { left: 0, right: window.innerWidth };
    if (box.right > frame.right + 1 || box.left < frame.left - 1) issues.push(`outside its frame: "${node.textContent.trim().slice(0, 40)}"`);
  }
  for (const node of document.querySelectorAll("button, a[href], select, input")) {
    const box = node.getBoundingClientRect();
    if (!box.width || box.width <= 2 || getComputedStyle(node).visibility === "hidden" || !inScope(node)) continue;
    if (node.closest(".ps-style-card") && node.classList.contains("ps-style-card") === false) continue;
    if (box.height < 43.5 || box.width < 43.5) issues.push(`touch target ${Math.round(box.width)}×${Math.round(box.height)}: "${(node.textContent || node.getAttribute("aria-label") || node.tagName).trim().slice(0, 30)}"`);
    if (node.disabled && !node.getAttribute("title") && !node.getAttribute("aria-describedby")) issues.push(`disabled without a reason: "${node.textContent.trim().slice(0, 30)}"`);
  }
  return issues;
}

// Moving examples are frozen at the same instant before each capture, so both skins show the same state.
async function freezeClips(page) {
  await page.evaluate(() => Promise.all([...document.querySelectorAll("video")].filter(v => v.getBoundingClientRect().top < innerHeight).map(v => new Promise(resolve => {
    const seek = () => { v.pause(); v.currentTime = 2; v.addEventListener("seeked", resolve, { once: true }); setTimeout(resolve, 4000); };
    if (v.readyState >= 1) seek(); else { v.preload = "auto"; v.addEventListener("loadedmetadata", seek, { once: true }); v.load(); setTimeout(resolve, 6000); }
  }))));
}

async function shot(page, name) {
  await page.waitForTimeout(400);
  await freezeClips(page);
  await page.evaluate(() => Promise.all([...document.images].filter(img => img.getBoundingClientRect().top < innerHeight * 2).map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; }))));
  await page.screenshot({ path: `${out}/${name}.jpg`, type: "jpeg", quality: 80 });
  const issues = await page.evaluate(audit);
  for (const issue of issues) problems.push(`${name}: ${issue}`);
}

for (const skin of ["cinema", "anime"]) for (const [width, height] of sizes) {
  const tag = `${skin}-${width}x${height}`;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  if (only !== "studio") {
  await page.goto(`${base}/glossary?u=${skin}`, { waitUntil: "networkidle" });
  await page.locator("[data-glossary-live]").waitFor({ state: "attached" });
  await shot(page, `glossary-framing-${tag}`);
  await page.locator("[data-glossary-search]").fill("dolly");
  await shot(page, `glossary-search-motion-${tag}`);
  await page.locator("[data-glossary-search]").fill("");
  await page.locator("[data-glossary-family]").selectOption("movement");
  await page.waitForTimeout(1200);
  await shot(page, `glossary-movement-${tag}`);
  await page.locator("[data-framing-open=tracking]").scrollIntoViewIfNeeded().catch(() => {});
  await page.locator("[data-glossary-family]").selectOption("movement");
  await page.locator("[data-framing-open=tracking]").click();
  await page.locator("[data-framing-detail=tracking]").waitFor();
  await shot(page, `glossary-detail-${tag}`);
  await page.locator("[data-framing-detail=tracking] [data-framing-copy-detail]").scrollIntoViewIfNeeded();
  await shot(page, `glossary-detail-terms-${tag}`);
  }
  if (only !== "glossary") {
    await page.goto(`${base}/studio?u=${skin}`, { waitUntil: "networkidle" });
    await page.locator("[data-barre-input]:not([readonly])").waitFor();
    await page.locator("[data-barre-input]").fill("A red paper kite over a quiet harbour");
    await page.locator("[data-topbar] [data-promptotheque]").click();
    await page.locator("[data-library-sheet] [data-framing-card]").first().waitFor();
    await shot(page, `studio-sheet-${tag}`);
    await page.locator("[data-library-sheet] .ps-library input[type=search]").fill("Schwenk");
    await page.locator("[data-framing-card=pan]").click();
    await page.locator("[data-framing-detail=pan]").waitFor();
    await page.locator("[data-framing-detail=pan] [data-framing-use-go]").scrollIntoViewIfNeeded();
    await shot(page, `studio-sheet-detail-${tag}`);
    await page.locator("[data-framing-detail=pan] [data-framing-use-go]").click();
    await page.locator("[data-barre-camera]").waitFor();
    await page.locator("[data-barre-camera]").scrollIntoViewIfNeeded();
    await shot(page, `studio-bar-camera-${tag}`);
  }
  await context.close();
}
// One French pass at the narrowest size: French terms run longest.
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addCookies([{ name: "u-ttu-locale", value: "fr", url: base }]);
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem("u-ttu-locale", "fr"));
  await page.goto(`${base}/glossary?u=anime`, { waitUntil: "networkidle" });
  await shot(page, "glossary-framing-anime-390x844-fr");
  await page.locator("[data-glossary-family]").selectOption("relational");
  await page.locator("[data-framing-open=over-the-shoulder]").click();
  await shot(page, "glossary-detail-anime-390x844-fr");
  await context.close();
}
await browser.close();
console.log(problems.length ? problems.join("\n") : "no layout problems found");
