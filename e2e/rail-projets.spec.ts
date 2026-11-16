import { expect, test } from "@playwright/test";
import { simulateComfy } from "./helpers/simulate-comfy";

// The rail reads uttu-coffre. Link, export and import stay on /mon-studio. Comfy is simulated.

const SIZES = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1024, height: 600 },
  { width: 1280, height: 800 },
];

async function seedVault(page: import("@playwright/test").Page) {
  await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open("uttu-coffre", 1);
      open.onupgradeneeded = () => {
        if (!open.result.objectStoreNames.contains("files")) open.result.createObjectStore("files", { keyPath: "path" });
      };
      open.onerror = () => reject(open.error ?? new Error("vault"));
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction("files", "readwrite");
        const store = tx.objectStore("files");
        const now = Date.now();
        store.put({ path: "Projets/atelier/_MOC.md", text: "# Atelier\n", updatedAt: now });
        store.put({ path: "Projets/harbour/_MOC.md", text: "# Harbour\n", updatedAt: now });
        store.put({ path: ".uttu/projet.json", text: JSON.stringify({ actif: "harbour" }), updatedAt: now });
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => reject(tx.error ?? new Error("seed"));
      };
    });
  });
}

test("le rail affiche les projets du coffre ; le lien, l’export et l’import restent sur Mon studio", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one run sets each viewport");
  test.setTimeout(120_000);
  await simulateComfy(page);
  await page.goto("/studio");
  await expect(page.locator("[data-rail-projects]")).toHaveCount(0);
  await seedVault(page);
  await page.reload();
  const rail = page.locator("[data-rail-projects]");
  await expect(rail).toHaveAccessibleName("Projet");
  await expect(rail.locator("[data-rail-project=harbour]")).toHaveAttribute("aria-current", "true");
  await expect(rail.locator("[data-rail-project=atelier]")).toBeVisible();
  await expect(rail.getByRole("button", { name: /export|import|obsidian|coffre/i })).toHaveCount(0);
  await rail.locator("[data-rail-project=atelier]").click();
  await expect(rail.locator("[data-rail-project=atelier]")).toHaveAttribute("aria-current", "true");
  await expect(rail.locator("[data-rail-project=harbour]")).not.toHaveAttribute("aria-current", "true");

  for (const size of SIZES) {
    await page.setViewportSize(size);
    await expect(rail).toBeVisible();
    for (const slug of ["atelier", "harbour"]) {
      const button = rail.locator(`[data-rail-project=${slug}]`);
      await expect(button).toBeVisible();
      const box = (await button.boundingBox())!;
      expect(box.height, `${size.width}×${size.height} ${slug}`).toBeGreaterThanOrEqual(44);
      expect(box.width, `${size.width}×${size.height} ${slug}`).toBeGreaterThanOrEqual(44);
      const name = button.locator(".u-rail-project-name");
      await expect(name).toBeVisible();
      await expect(name).not.toHaveCSS("display", "none");
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${size.width}×${size.height}`).toBeLessThanOrEqual(1);
  }

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/mon-studio");
  await page.locator("[data-library-settings]").click();
  const folder = page.locator("#u-coffre-body");
  await expect(folder).toBeVisible();
  await expect(folder).toContainText("Sur Chrome ou Edge, sur un ordinateur");
  await expect(folder).toContainText("Safari, Firefox et le téléphone");
  await expect(folder.getByRole("button", { name: "Relier mon coffre Obsidian" })).toBeEnabled();
  await expect(folder.getByRole("button", { name: "Exporter mon studio" })).toBeVisible();
  await expect(folder.getByText("Importer depuis Obsidian", { exact: true })).toBeVisible();
  await expect(page.locator("[data-rail-projects]").getByText("Exporter mon studio")).toHaveCount(0);
  await expect(page.locator("[data-rail-projects]").getByText("Relier mon coffre Obsidian")).toHaveCount(0);
});
