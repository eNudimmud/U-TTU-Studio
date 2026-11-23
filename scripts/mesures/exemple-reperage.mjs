// Exemple honnête « Repérer un lieu », partie gratuite : capture la vraie vue 3D du studio (sans Comfy).
// Usage : serveur local du studio lancé (BASE, défaut http://127.0.0.1:3100), puis
//   node scripts/mesures/exemple-reperage.mjs [lieu] [cadrage] [dossier]
// Écrit : vue-3d.png, cadre.jpg, cadre.depth.png, cadre.lines.png, cadre.json, devis.txt.
// Ne clique JAMAIS sur « Créer le décor » ni sur la confirmation : le rendu payant se fait à la main,
// après le oui de JD sur le montant (docs/mesures/exemple-reperage.md).
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = process.env.BASE ?? "http://127.0.0.1:3100";
const [lieu = "Place Saint-François, Lausanne", cadrage = "sol", out = "mesures-exemple-reperage"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: "fr-FR", acceptDownloads: true });
const hosts = new Set();
page.on("request", request => { try { hosts.add(new URL(request.url()).host); } catch { /* ignore */ } });
await page.goto(`${BASE}/studio#outils/reperage`);
await page.locator("[data-rep3d-open]").click();
const sheet = page.getByRole("dialog", { name: "Un vrai lieu en décor" });
const search = sheet.getByRole("searchbox", { name: "Une adresse, une place, une ville" });
await search.fill(lieu);
await search.press("Enter");
await page.waitForTimeout(4000);
if ((await sheet.getAttribute("data-rep3d-state")) !== "ready") {
  const first = sheet.locator("[data-rep3d-result], li button").first();
  if (await first.count()) await first.click();
}
await page.waitForSelector("[data-rep3d-state=ready]", { timeout: 90_000 });
// Real roofs (swissBUILDINGS3D) when the place is in Switzerland: wait for them, never forever.
await page.waitForSelector("[data-rep3d-roofs=ready], [data-rep3d-roofs=off], [data-rep3d-roofs=none]", { timeout: 60_000 }).catch(() => {});
await page.locator(`[data-framing=${cadrage}]`).click();
await page.waitForTimeout(8000);
await page.locator("[data-rep3d-stage] canvas").screenshot({ path: `${out}/vue-3d.png` });
await page.locator("[data-rep3d-capture]").click();
await page.waitForSelector("[data-capture-done] img", { timeout: 60_000 });
const names = ["cadre.jpg", "cadre.depth.png", "cadre.lines.png", "cadre.json"];
const buttons = page.locator("[data-rep3d-exports] button");
for (let index = 0; index < names.length; index += 1) {
  const [download] = await Promise.all([page.waitForEvent("download"), buttons.nth(index).click()]);
  await download.saveAs(`${out}/${names[index]}`);
}
// The quote shown on the paid button, read only.
const devis = (await page.locator("[data-rep3d-create]").textContent())?.trim() ?? "";
writeFileSync(`${out}/devis.txt`, `${devis}\n`);
console.log("devis", devis);
console.log("hosts", [...hosts].sort().join(" "));
await browser.close();
