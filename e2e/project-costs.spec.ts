import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// « Coûts du projet » on Mes créations: the quote and the real cost of each creation, as a CSV an
// agency can attach to its invoice. The vault is seeded; nothing runs.

const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

async function seedVault(page: import("@playwright/test").Page) {
  await page.evaluate(async png => {
    const bytes = Uint8Array.from(atob(png), c => c.charCodeAt(0));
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
        const note = (fields: Record<string, string | number | null>) => `---\n${Object.entries(fields).map(([k, v]) => `${k}: ${v === null ? "" : JSON.stringify(v)}`).join("\n")}\n---\n\n# x\n`;
        store.put({ path: "Projets/agence/_MOC.md", text: "# Agence\n", updatedAt: now });
        store.put({ path: ".uttu/projet.json", text: JSON.stringify({ actif: "agence" }), updatedAt: now });
        store.put({ path: "Projets/agence/Assets/affiche.png", blob: new Blob([bytes], { type: "image/png" }), updatedAt: now });
        store.put({ path: "Projets/agence/Assets/affiche.md", text: note({ type: "asset", date: "2026-11-20T10:15:00.000Z", nom: "Affiche", geste: "", template: "bytedance/seedream-5.5", devis: 8.44, cout: 8.4, media: "Projets/agence/Assets/affiche.png", statut: "pret" }), updatedAt: now });
        store.put({ path: "Projets/agence/Assets/teaser.png", blob: new Blob([bytes], { type: "image/png" }), updatedAt: now });
        store.put({ path: "Projets/agence/Assets/teaser.md", text: note({ type: "asset", date: "2026-11-21T09:00:00.000Z", nom: "Teaser", geste: "", template: "pruna/p-video-2", devis: 22.65, cout: null, media: "Projets/agence/Assets/teaser.png", statut: "pret" }), updatedAt: now });
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => reject(tx.error ?? new Error("seed"));
      };
    });
  }, PNG);
}

test("Mes créations : total réel du projet et CSV des coûts pour la facture", async ({ page }) => {
  await page.goto("/mon-studio");
  await seedVault(page);
  await page.reload();
  const total = page.locator("[data-costs-total]");
  await expect(total).toHaveText("2 créations · coût réel lu : 8,4 crédits · 1 sans coût lu", { timeout: 20_000 });
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("[data-costs-csv]").click()]);
  expect(download.suggestedFilename()).toMatch(/^couts-agence-\d{4}-\d{2}-\d{2}\.csv$/);
  const csv = readFileSync((await download.path())!, "utf8");
  const lines = csv.replace(/^\uFEFF/, "").trim().split("\r\n");
  expect(lines[0]).toBe("Date;Type;Nom;Outil;Modèle;Devis (crédits estimés);Coût réel (crédits);Fichier");
  expect(lines[1]).toBe("2026-11-20 10:15;Fichier;Affiche;;bytedance/seedream-5.5;8,44;8,4;Projets/agence/Assets/affiche.png");
  expect(lines[2]).toBe("2026-11-21 09:00;Fichier;Teaser;;pruna/p-video-2;22,65;;Projets/agence/Assets/teaser.png");
  expect(lines[3]).toBe("Total;;;;;31,09;8,4;");
});
